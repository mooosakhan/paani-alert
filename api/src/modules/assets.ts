import { KINDS, type AssetRow, type Kind } from "@paani/shared";
import { Router } from "express";
import { z } from "zod";
import { ApiError, isDuplicate, notFound } from "../lib/errors";
import { Asset, Organization, type AssetDoc, type OrgDoc } from "../models";
import { staff } from "./auth";
import { objectId } from "./public";

export const assetsRouter = Router();

const row = (a: AssetDoc): AssetRow => ({
  id: a.id, code: a.code, name: a.name, kind: a.kind, areaKey: a.areaKey, isActive: a.isActive, isSample: a.isSample,
  lat: a.location?.coordinates[1] ?? null, lng: a.location?.coordinates[0] ?? null, routeLabel: a.routeLabel ?? null, driverLabel: a.driverLabel ?? null,
});

const text = (max: number, message: string) => z.string(message).trim().min(1, message).max(max, `Keep it under ${max} characters.`);
const fields = z.object({
  kind: z.enum(KINDS),
  code: z.string("Add a code.").trim().toUpperCase().regex(/^[A-Z0-9-]{1,32}$/, "Use only letters, numbers and - in the code."),
  name: text(80, "Add a name."),
  areaKey: text(60, "Choose an area."),
  lat: z.number().min(-90).max(90).nullish(),
  lng: z.number().min(-180).max(180).nullish(),
  routeLabel: z.string().trim().max(80).nullish(),
  driverLabel: z.string().trim().max(80).nullish(),
});
type Fields = z.infer<typeof fields>;

const point = (f: Pick<Fields, "lat" | "lng">) =>
  typeof f.lat === "number" && typeof f.lng === "number" ? { type: "Point" as const, coordinates: [f.lng, f.lat] } : undefined;

function check(org: OrgDoc, f: Fields) {
  if (!org.kinds.includes(f.kind)) throw new ApiError(400, "invalid", "Your organization does not look after this kind.");
  if (!org.areas.some((a) => a.key === f.areaKey)) throw new ApiError(400, "invalid", "Choose an area from your list.");
  if (f.kind === "water_point" && !point(f)) throw new ApiError(400, "invalid", "Add the location first, so the point shows on the map.");
}

async function add(org: OrgDoc, f: Fields) {
  check(org, f);
  try {
    const { lat: _lat, lng: _lng, ...rest } = f;
    const asset = await Asset.create({ ...rest, orgId: org._id, location: f.kind === "water_point" ? point(f) : undefined });
    // Pehli cheez jurte hi organization report lene lagti hai
    await Organization.updateOne({ _id: org._id, status: "setup" }, { status: "active" });
    return asset;
  } catch (error) {
    if (isDuplicate(error)) throw new ApiError(409, "code_used", `The code ${f.code} is already used.`);
    throw error;
  }
}

// PA-009 ke baad PA-010. Sab se bara number jis shuruaat ka hai wahi chalta rahe.
export async function nextCode(org: OrgDoc, kind: Kind) {
  const last = await Asset.find({ orgId: org._id, kind }).select("code").sort({ _id: -1 }).limit(2000);
  let best = { prefix: kind === "truck" ? "TR-" : "PA-", n: 0 };
  for (const a of last) {
    const m = a.code.match(/^(.*?)(\d{1,6})$/);
    if (m && (best.n === 0 || Number(m[2]) > best.n)) best = { prefix: m[1], n: Number(m[2]) };
  }
  return best.prefix + String(best.n + 1).padStart(3, "0");
}

assetsRouter.get("/assets", async (req, res) => {
  const { org, orgId } = staff(req);
  const [assets, ...codes] = await Promise.all([Asset.find({ orgId }).sort({ code: 1 }), ...org.kinds.map((k) => nextCode(org, k))]);
  res.json({ assets: assets.map(row), nextCode: Object.fromEntries(org.kinds.map((k, i) => [k, codes[i]])) });
});

assetsRouter.post("/assets", async (req, res) => {
  res.status(201).json({ asset: row(await add(staff(req).org, fields.parse(req.body))) });
});

// Code nahi badalta: plate par chhap chuka hota hai
assetsRouter.patch("/assets/:id", async (req, res) => {
  const { org, orgId } = staff(req);
  const asset = await Asset.findOne({ _id: objectId.parse(req.params.id), orgId });
  if (!asset) throw notFound("This point");
  const body = fields.omit({ code: true, kind: true }).partial().extend({ isActive: z.boolean().optional() }).parse(req.body);
  const now = row(asset);
  const next = { ...now, ...body, code: asset.code, kind: asset.kind };
  check(org, next);
  asset.set({
    name: next.name, areaKey: next.areaKey, routeLabel: next.routeLabel ?? null, driverLabel: next.driverLabel ?? null, isActive: next.isActive,
    ...(asset.kind === "water_point" && { location: point(next) }),
  });
  await asset.save();
  res.json({ asset: row(asset) });
});

// Aik kharab line baqi ko na roke: jo sahi hain jur jati hain, baqi ki wajah wapas aati hai
assetsRouter.post("/assets/import", async (req, res) => {
  const { org } = staff(req);
  const { rows } = z.object({ rows: z.array(z.unknown()).min(1, "The file has no rows.").max(500, "Add up to 500 at a time.") }).parse(req.body);
  const errors: { row: number; message: string }[] = [];
  let added = 0;
  for (const [i, raw] of rows.entries()) {
    try {
      const parsed = fields.safeParse(raw);
      if (!parsed.success) throw new ApiError(400, "invalid", parsed.error.issues[0].message);
      await add(org, parsed.data);
      added++;
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      errors.push({ row: i + 1, message: error.message });
    }
  }
  res.json({ added, errors });
});
