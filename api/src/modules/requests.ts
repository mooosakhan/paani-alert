import { hasFeature, KINDS, offerOf, PEOPLE_RANGES, REQUEST_STEPS, type PublicRequest, type RequestGroupView, type RequestsPage } from "@paani/shared";
import { Router } from "express";
import { z } from "zod";
import { randomToken } from "../lib/crypto";
import { ApiError, isDuplicate, notFound } from "../lib/errors";
import { Asset, Organization, RequestGroup, WaterRequest, type OrgDoc } from "../models";
import { staff } from "./auth";
import { deviceId, findOrg, mustAcceptReports, objectId, writeLimits } from "./public";
import { areaName } from "./views";

const mustHave = (org: OrgDoc, kind?: (typeof KINDS)[number]) => {
  if (!hasFeature(org, "requests", kind)) throw new ApiError(403, "feature_off", "This organization is not taking requests.");
};

// ---------- Aam log ----------

export const publicRequestsRouter = Router();

const phone = z
  .string("Add your phone number.")
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ""))
  .refine((v) => /^(\+?92|0)3\d{9}$/.test(v), "Write the phone number like 0300 1234567.");

publicRequestsRouter.post("/orgs/:slug/requests", ...writeLimits, async (req, res) => {
  const body = z
    .object({
      deviceId, kind: z.enum(KINDS), areaKey: z.string("Choose an area.").max(60),
      landmark: z.string("Add the closest landmark.").trim().min(2, "Add the closest landmark.").max(120, "Keep the landmark under 120 characters."),
      lat: z.number().min(-90).max(90).nullish(), lng: z.number().min(-180).max(180).nullish(),
      people: z.enum(PEOPLE_RANGES, "Choose how many people would use it."),
      need: z.string().trim().max(60).default(""),
      source: z.string().trim().max(300, "Keep it under 300 characters.").default(""),
      phone,
    })
    .parse(req.body);
  const org = await findOrg(String(req.params.slug));
  mustAcceptReports(org);
  mustHave(org, body.kind);
  const orgId = org._id;
  if (!org.areas.some((a) => a.key === body.areaKey)) throw new ApiError(400, "invalid", "Choose an area from the list.");
  const { choices } = offerOf(org);
  if (body.kind === "water_point" ? choices.length > 0 && !choices.includes(body.need) : body.need) throw new ApiError(400, "invalid", "Choose what you need.");

  const area = { orgId, kind: body.kind, areaKey: body.areaKey, isOpen: true };
  const openGroup = () =>
    RequestGroup.findOneAndUpdate(area, { $setOnInsert: { steps: [{ status: "received", at: new Date() }] } }, { upsert: true, returnDocument: "after" });
  const group = (await openGroup().catch((error) => (isDuplicate(error) ? openGroup() : Promise.reject(error))))!;

  // Wahi phone dobara: apni hi darkhwast theek hoti hai, ginti nahi barhti
  const { deviceId: device, kind: _k, areaKey: _a, ...details } = body;
  const save = () =>
    WaterRequest.findOneAndUpdate(
      { orgId, groupId: group._id, deviceId: device },
      { $set: details, $setOnInsert: { trackingToken: randomToken() } },
      { upsert: true, returnDocument: "after" },
    );
  const mine = (await save().catch((error) => (isDuplicate(error) ? save() : Promise.reject(error))))!;
  await RequestGroup.updateOne({ _id: group._id, orgId }, { count: await WaterRequest.countDocuments({ orgId, groupId: group._id }) });
  res.status(201).json({ token: mine.trackingToken });
});

publicRequestsRouter.get("/requests/:token", async (req, res) => {
  const token = String(req.params.token);
  // orgId ke baghair: token khud raaz hai
  const mine = /^[\w-]{22}$/.test(token) ? await WaterRequest.findOne({ trackingToken: token }).setOptions({ skipTenant: true }) : null;
  if (!mine) throw notFound("This request");
  const [org, group] = await Promise.all([Organization.findById(mine.orgId), RequestGroup.findOne({ _id: mine.groupId, orgId: mine.orgId })]);
  if (!org || !group) throw notFound("This request");
  const asset = group.assetId && (await Asset.findOne({ _id: group.assetId, orgId: org._id, isActive: true }));
  const body: PublicRequest = {
    offer: offerOf(org), need: mine.need,
    now: new Date().toISOString(), orgSlug: org.slug, orgName: org.name, brandColor: org.brandColor, kind: group.kind,
    areaName: areaName(org, group.areaKey), landmark: mine.landmark, people: mine.people, count: group.count,
    status: group.status, reason: group.reason ?? null, steps: group.steps.map((s) => ({ status: s.status as PublicRequest["status"], at: s.at.toISOString() })),
    pointCode: asset ? asset.code : null,
  };
  res.set("Cache-Control", "no-store").json(body);
});

// ---------- Manager ----------

export const manageRequestsRouter = Router();

manageRequestsRouter.get("/requests", async (req, res) => {
  const { org, orgId } = staff(req);
  mustHave(org);
  const groups = await RequestGroup.find({ orgId, count: { $gt: 0 } }).sort({ isOpen: -1, count: -1, _id: -1 }).limit(100);
  const requests = await WaterRequest.find({ orgId, groupId: { $in: groups.map((g) => g._id) } }).sort({ createdAt: -1 }).limit(2000);
  const view: RequestGroupView[] = groups.map((g) => ({
    id: g.id, kind: g.kind, areaKey: g.areaKey, areaName: areaName(org, g.areaKey), status: g.status, reason: g.reason ?? null, count: g.count,
    assetId: g.assetId ? String(g.assetId) : null, createdAt: g.createdAt.toISOString(),
    isSample: requests.some((r) => r.groupId.equals(g._id) && r.deviceId.startsWith("sample-")), // asli phone ki id hamesha hex hoti hai
    requests: requests
      .filter((r) => r.groupId.equals(g._id))
      .map((r) => ({ landmark: r.landmark, need: r.need, people: r.people, source: r.source, phone: r.phone ?? null, lat: r.lat ?? null, lng: r.lng ?? null, at: r.createdAt.toISOString() })),
  }));
  res.json({ offer: offerOf(org), groups: view } satisfies RequestsPage);
});

manageRequestsRouter.post("/requests/:id/status", async (req, res) => {
  const { org, orgId } = staff(req);
  mustHave(org);
  const { status, reason } = z
    .object({ status: z.enum([...REQUEST_STEPS, "declined"]), reason: z.string().trim().max(300, "Keep the reason under 300 characters.").optional() })
    .parse(req.body);
  if (status === "declined" && !reason) throw new ApiError(400, "invalid", "A reason is needed before you can send the answer.");
  const group = await RequestGroup.findOne({ _id: objectId.parse(req.params.id), orgId });
  if (!group) throw notFound("This request");
  const at = REQUEST_STEPS.indexOf(group.status as (typeof REQUEST_STEPS)[number]);
  const reopen = group.status === "declined" && status === "received";
  const forward = group.isOpen && (status === "declined" || REQUEST_STEPS.indexOf(status) === at + 1);
  if (!reopen && !forward) throw new ApiError(409, "changed", "This request was just changed. Reload the page.");
  const isOpen = status !== "declined" && status !== "running";
  try {
    const done = await RequestGroup.updateOne(
      { _id: group._id, orgId, status: group.status },
      {
        $set: { status, isOpen, reason: status === "declined" ? reason : null, closedAt: isOpen ? null : new Date(), ...(reopen && { steps: [{ status, at: new Date() }] }) },
        ...(!reopen && { $push: { steps: { status, at: new Date() } } }),
      },
    );
    if (done.modifiedCount === 0) throw new ApiError(409, "changed", "This request was just changed. Reload the page.");
  } catch (error) {
    if (isDuplicate(error)) throw new ApiError(409, "newer_open", "This area already has newer requests. Use those.");
    throw error;
  }
  res.status(204).end();
});

// Plant chal para: us ka point aur plate ban chuke hain
manageRequestsRouter.post("/requests/:id/asset", async (req, res) => {
  const { orgId } = staff(req);
  const { assetId } = z.object({ assetId: objectId }).parse(req.body);
  if (!(await Asset.exists({ _id: assetId, orgId }))) throw notFound("This point");
  const done = await RequestGroup.updateOne({ _id: objectId.parse(req.params.id), orgId, status: "running" }, { assetId });
  if (done.matchedCount === 0) throw notFound("This request");
  res.status(204).end();
});

// Band hone ke 90 din baad phone number mit jata hai
export async function forgetOldPhones(now = Date.now()) {
  const closed = await RequestGroup.find({ isOpen: false, closedAt: { $lt: new Date(now - 90 * 86_400_000) } }).select("_id").setOptions({ skipTenant: true });
  if (closed.length === 0) return;
  await WaterRequest.updateMany({ groupId: { $in: closed.map((g) => g._id) }, phone: { $ne: null } }, { phone: null }).setOptions({ skipTenant: true });
}
