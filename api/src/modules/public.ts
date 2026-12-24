import { hasFeature, MAX_NOTE, offerOf, onFeatures, STILL_BROKEN_REASONS, type AssetPage, type PublicAsset, type PublicOrg, type Track } from "@paani/shared";
import { Router, type Request } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { config } from "../config";
import { ApiError, notFound } from "../lib/errors";
import { suggestProblem } from "../lib/gemini";
import { clientIp } from "../lib/ip";
import { limit } from "../lib/rate-limit";
import { readPhoto } from "../lib/storage";
import { Asset, Organization, Photo, Report, type AssetDoc, type OrgDoc, type ReportDoc } from "../models";
import { mapPins } from "./views";
import { photoUpload, photoUrl, savePhoto } from "./photos";
import { confirmWorks, lastRepairHours, meToo, nearestSafeAsset, reopenReport, submitReport } from "./report-service";

export const publicRouter = Router();

// Pakistan mein aik IP ke peeche hazaron mobile users hote hain, is liye IP ki had narm aur phone ki sakht hai.
const deviceKey = (req: Request) => `${clientIp(req)}|${String(req.body?.deviceId ?? "")}`;
export const writeLimits = [limit(10, 300), limit(10, 15, deviceKey)];

export const objectId = z.string().refine((v) => /^[0-9a-f]{24}$/i.test(v), "This link is not valid.");
export const deviceId = z.string("Please reload the page.").regex(/^[0-9a-f-]{32,36}$/i, "Please reload the page.");
const note = z.string().trim().max(MAX_NOTE, `Keep the note under ${MAX_NOTE} characters.`).optional();

// ---------- Dhoondna ----------

// "saylani" ya "saylani.musakhan.tech". Slug mein nuqta nahi ho sakta, is liye dono kabhi nahi takrate.
export async function findOrg(key: string) {
  const org = /^[a-z0-9-]{2,40}$/.test(key)
    ? await Organization.findOne({ slug: key })
    : /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(key) && key.length <= 253
      ? await Organization.findOne({ domains: key })
      : null;
  if (!org) throw notFound("This organization");
  return org;
}

async function findAsset(org: OrgDoc, rawCode: string) {
  const code = rawCode.trim().toUpperCase();
  const asset = /^[A-Z0-9-]{1,32}$/.test(code) ? await Asset.findOne({ orgId: org._id, code, isActive: true }) : null;
  if (!asset) throw notFound("This plate");
  return asset;
}

// orgId ke baghair: token khud raaz hai, aur sirf isi aik report ko kholta hai.
async function findByToken(token: string) {
  const report = /^[\w-]{22}$/.test(token) ? await Report.findOne({ trackingToken: token }).setOptions({ skipTenant: true }) : null;
  if (!report) throw notFound("This report");
  return report;
}

export function mustAcceptReports(org: OrgDoc) {
  if (org.status !== "active") throw new ApiError(403, "org_paused", "This organization is not taking reports right now.");
}

// ---------- Kya dikhana hai ----------

const orgView = (org: OrgDoc): PublicOrg => ({
  slug: org.slug, name: org.name, brandColor: org.brandColor, kinds: [...org.kinds], acceptsReports: org.status === "active",
  features: onFeatures(org), areas: org.areas.map((a) => ({ key: a.key, name: a.name })),
  offer: offerOf(org),
});

const assetView = (org: OrgDoc, a: AssetDoc): PublicAsset => ({
  code: a.code,
  name: a.name,
  kind: a.kind,
  areaName: org.areas.find((x) => x.key === a.areaKey)?.name ?? a.areaKey,
  routeLabel: a.routeLabel ?? null,
  driverLabel: a.driverLabel ?? null,
  isSample: a.isSample,
});

async function trackView(r: ReportDoc): Promise<Track> {
  const [org, asset] = await Promise.all([Organization.findById(r.orgId), Asset.findOne({ _id: r.assetId, orgId: r.orgId })]);
  if (!org || !asset) throw notFound("This report");
  return {
    now: new Date().toISOString(),
    org: orgView(org),
    asset: assetView(org, asset),
    status: r.status,
    problemKey: r.problemKey,
    problemTitle: r.problemTitle,
    targetHours: r.targetHours,
    closeWith: r.closeWith,
    affected: r.affectedCount,
    reopenCount: r.reopenCount,
    createdAt: r.createdAt.toISOString(),
    assignedAt: r.assignedAt?.toISOString() ?? null,
    resolvedAt: r.resolvedAt?.toISOString() ?? null,
    dueAt: r.dueAt.toISOString(),
    photoUrl: photoUrl(r.photoId),
    resolvePhotoUrl: photoUrl(r.resolvePhotoId),
    answerText: r.answerText ?? null,
    unsafe: r.isOpen && r.isUnsafe && hasFeature(org, "unsafeWarning", r.kind),
  };
}

// ---------- Scan ----------

// App ke liye: sirf woh organizations jin ka map ya technician signup sab ke liye khula hai
publicRouter.get("/orgs", async (_req, res) => {
  const orgs = await Organization.find({ status: "active" }).sort({ name: 1 }).limit(200);
  const open = orgs.map(orgView).filter((o) => o.features.includes("publicMap") || o.features.includes("techSignup"));
  res.json({ orgs: open });
});

publicRouter.get("/orgs/:slug", async (req, res) => {
  res.json(orgView(await findOrg(req.params.slug)));
});

publicRouter.get("/orgs/:slug/assets/:code", async (req, res) => {
  const org = await findOrg(req.params.slug);
  const asset = await findAsset(org, req.params.code);
  const [open, lastHours] = await Promise.all([
    Report.find({ orgId: org._id, assetId: asset._id, isOpen: true }).sort({ affectedCount: -1, dueAt: 1 }),
    lastRepairHours(org._id, asset._id),
  ]);
  const unsafe = hasFeature(org, "unsafeWarning", asset.kind) ? open.find((r) => r.isUnsafe) : undefined;
  const nearest = unsafe ? await nearestSafeAsset(org._id, asset) : null;

  const page: AssetPage = {
    now: new Date().toISOString(),
    asset: assetView(org, asset),
    problems: org.problems
      .filter((p) => p.kind === asset.kind && p.isOn)
      .map(({ key, label, title, targetHours }) => ({ key, label, title, targetHours })),
    lastRepairHours: lastHours,
    openReports: open.map((r) => ({
      id: r.id, title: r.problemTitle, affected: r.affectedCount, targetHours: r.targetHours,
      createdAt: r.createdAt.toISOString(), dueAt: r.dueAt.toISOString(), assigned: r.status === "assigned", photoUrl: photoUrl(r.photoId),
    })),
    unsafe: unsafe
      ? {
          title: unsafe.problemTitle,
          token: unsafe.trackingToken,
          nearest: nearest?.location
            ? { code: nearest.code, name: nearest.name, lat: nearest.location.coordinates[1], lng: nearest.location.coordinates[0] }
            : null,
        }
      : null,
  };
  res.json(page);
});

// ---------- Report ----------

publicRouter.post("/orgs/:slug/photos", limit(10, 200), photoUpload, async (req, res) => {
  const org = await findOrg(String(req.params.slug));
  mustAcceptReports(org);
  res.status(201).json({ id: await savePhoto(req, org._id, "report") });
});

// Photo se masle ki tajweez. Na aaye to bhi 200: banda khud chun leta hai.
publicRouter.post("/orgs/:slug/photos/:id/analyze", limit(10, 100), async (req, res) => {
  const org = await findOrg(String(req.params.slug));
  const { code } = z.object({ code: z.string().max(40) }).parse(req.body);
  const asset = await findAsset(org, code);
  const photo = await Photo.findOneAndUpdate(
    { _id: objectId.parse(req.params.id), orgId: org._id, purpose: "report", state: "temp", analyzed: { $ne: true } },
    { analyzed: true }, // har photo aik hi dafa: AI ka kharcha koi barha na sake
  );
  if (!photo || !hasFeature(org, "photoAi", asset.kind)) return void res.json({ problemKey: null });
  const choices = org.problems.filter((p) => p.kind === asset.kind && p.isOn).map((p) => ({ key: p.key, title: p.title }));
  const thing = asset.kind === "truck" ? "water tanker truck" : "public drinking water point";
  res.json({ problemKey: config.GEMINI_API_KEY ? await suggestProblem(await readPhoto(photo.storageKey), thing, choices) : null });
});

// Public map: sirf jagah aur haalat
publicRouter.get("/orgs/:slug/map", async (req, res) => {
  const org = await findOrg(req.params.slug);
  if (!hasFeature(org, "publicMap", "water_point")) throw notFound("This map");
  res.json({ now: new Date(), pins: await mapPins(org) });
});

const reportBody = z.object({
  code: z.string("Scan the plate again.").max(40),
  problemKey: z.string("Choose what is wrong.").min(1, "Choose what is wrong.").max(60),
  photoId: objectId.optional(),
  deviceId,
  note,
  where: z.string().trim().max(200, "Keep the place under 200 characters.").optional(),
});

publicRouter.post("/orgs/:slug/reports", ...writeLimits, async (req, res) => {
  const body = reportBody.parse(req.body);
  const org = await findOrg(String(req.params.slug));
  mustAcceptReports(org);
  const asset = await findAsset(org, body.code);
  const sent = await submitReport(org, asset, body);
  res.status(sent.merged ? 200 : 201).json(sent);
});

publicRouter.post("/orgs/:slug/reports/:id/me-too", ...writeLimits, async (req, res) => {
  const who = z.object({ deviceId }).parse(req.body);
  const id = objectId.parse(req.params.id);
  const org = await findOrg(String(req.params.slug));
  mustAcceptReports(org);
  res.json(await meToo(org._id, id, who));
});

// ---------- Tracking ----------

publicRouter.get("/track/:token", async (req, res) => {
  res.set("Cache-Control", "no-store").json(await trackView(await findByToken(req.params.token)));
});

publicRouter.post("/track/:token/works", ...writeLimits, async (req, res) => {
  const body = z.object({ deviceId }).parse(req.body);
  await confirmWorks(await findByToken(String(req.params.token)), body.deviceId);
  res.status(204).end();
});

publicRouter.post("/track/:token/still-broken", ...writeLimits, async (req, res) => {
  const body = z
    .object({ deviceId, reason: z.enum(STILL_BROKEN_REASONS, "Choose what you see."), photoId: objectId.optional(), note })
    .parse(req.body);
  const report = await findByToken(String(req.params.token));
  const org = await Organization.findById(report.orgId);
  if (!org) throw notFound("This report");
  mustAcceptReports(org);
  res.json(await reopenReport(report, body));
});
