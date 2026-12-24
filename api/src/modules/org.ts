import { BRAND_COLORS, FEATURE_KEYS, KINDS, type OrgSettings } from "@paani/shared";
import { Router } from "express";
import { z } from "zod";
import { ApiError } from "../lib/errors";
import { Asset, AuditLog, Organization, type OrgDoc } from "../models";
import { requireRole, staff } from "./auth";

// Owner ki settings. Super admin bhi platform.ts mein yehi qaide chalata hai.

export const colorField = z.enum(BRAND_COLORS.map(([, hex]) => hex), "Choose one of the colours. Red, amber and teal are kept for status.");
export const nameField = z.string("Add the organization name.").trim().min(2, "Add the organization name.").max(60, "Keep the name under 60 characters.");
export const featureList = z.array(z.enum(FEATURE_KEYS as [string, ...string[]]));

const problemField = z.object({
  key: z.string().regex(/^[a-z0-9_]{1,40}$/).optional(), // na ho to naya masla
  kind: z.enum(KINDS),
  label: z.string().trim().min(1, "Every problem needs a name.").max(40, "Keep the problem name under 40 characters."),
  targetHours: z.number().int().min(1, "The target must be at least 1 hour.").max(720, "The target can be up to 30 days."),
  isUnsafe: z.boolean().default(false),
  routing: z.enum(["auto", "manager_only"]).default("auto"),
  isOn: z.boolean(),
});
export const problemsField = z.array(problemField).min(1).max(40);

// key nahi badalti: purani reports isi se jurti hain.
export function mergeProblems(org: Pick<OrgDoc, "kinds" | "problems">, input: z.infer<typeof problemsField>) {
  const used = new Set(org.problems.map((p) => p.key));
  const next = input.map((p) => {
    if (!org.kinds.includes(p.kind)) throw new ApiError(400, "invalid", "Your organization does not look after this kind.");
    const old = org.problems.find((o) => o.key === p.key);
    if (old) {
      const renamed = old.label !== p.label;
      return { key: old.key, kind: old.kind, closeWith: old.closeWith, labelUr: renamed ? "" : old.labelUr, title: renamed ? p.label : old.title, label: p.label, targetHours: p.targetHours, isUnsafe: p.isUnsafe, routing: p.routing, isOn: p.isOn };
    }
    const stem = p.label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 30) || "problem";
    let key = stem;
    for (let i = 2; used.has(key); i++) key = `${stem}_${i}`;
    used.add(key);
    return { ...p, key, title: p.label, labelUr: "", closeWith: p.kind === "truck" ? ("answer" as const) : ("photo" as const) };
  });
  // Jo list se hata diya woh mita nahi, band ho jata hai
  const missing = org.problems.filter((o) => !next.some((n) => n.key === o.key)).map((o) => ({
    key: o.key, kind: o.kind, label: o.label, title: o.title, labelUr: o.labelUr, targetHours: o.targetHours, isUnsafe: o.isUnsafe, routing: o.routing, closeWith: o.closeWith, isOn: false,
  }));
  const all = [...next, ...missing];
  for (const kind of org.kinds) {
    if (!all.some((p) => p.kind === kind && p.isOn)) throw new ApiError(400, "invalid", "Keep at least one problem on.");
  }
  return all;
}

export const settingsView = (org: OrgDoc): OrgSettings => ({
  slug: org.slug, name: org.name, domain: org.domains[0] ?? null, brandColor: org.brandColor, kinds: [...org.kinds], status: org.status,
  allowedFeatures: [...org.allowedFeatures] as OrgSettings["features"], features: [...org.features] as OrgSettings["features"],
  areas: org.areas.map((a) => ({ key: a.key, name: a.name })),
  problems: org.problems.map((p) => ({
    key: p.key, kind: p.kind, label: p.label, title: p.title, labelUr: p.labelUr, targetHours: p.targetHours, isUnsafe: p.isUnsafe, routing: p.routing, closeWith: p.closeWith, isOn: p.isOn,
  })),
});

export const orgRouter = Router();
orgRouter.use(...requireRole("org_owner"));

orgRouter.get("/settings", (req, res) => void res.json(settingsView(staff(req).org)));

orgRouter.patch("/settings", async (req, res) => {
  const { org, orgId, user } = staff(req);
  const body = z
    .object({
      name: nameField.optional(), brandColor: colorField.optional(), features: featureList.optional(), problems: problemsField.optional(),
      areas: z.array(z.object({ key: z.string().max(60).optional(), name: z.string().trim().min(2, "Every area needs a name.").max(40, "Keep the area name under 40 characters.") })).max(100).optional(),
    })
    .parse(req.body);
  const before = settingsView(org);

  if (body.name) org.name = body.name;
  if (body.brandColor) org.brandColor = body.brandColor;
  if (body.features) {
    if (body.features.some((f) => !org.allowedFeatures.includes(f))) throw new ApiError(403, "feature_off", "Paani Alert has not turned this feature on for you.");
    org.features = body.features;
  }
  if (body.problems) org.set("problems", mergeProblems(org, body.problems));
  if (body.areas) {
    const keys = new Set(org.areas.map((a) => a.key));
    const kept = new Set(body.areas.map((a) => a.key).filter((k) => k && keys.has(k)));
    const used = (await Asset.distinct("areaKey", { orgId })) as string[];
    const lost = org.areas.find((a) => used.includes(a.key) && !kept.has(a.key));
    if (lost) throw new ApiError(409, "area_used", `${lost.name} still has points in it, so it cannot be removed.`);
    const names = body.areas.map((a) => a.name.toLowerCase());
    if (new Set(names).size !== names.length) throw new ApiError(400, "invalid", "Two areas have the same name.");
    org.set("areas", body.areas.map((a) => {
      if (a.key && keys.has(a.key)) return { key: a.key, name: a.name };
      const stem = a.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "area";
      let key = stem;
      for (let i = 2; keys.has(key); i++) key = `${stem}-${i}`;
      keys.add(key);
      return { key, name: a.name };
    }));
  }
  await org.save();
  const after = settingsView((await Organization.findById(orgId))!);
  await AuditLog.create({ orgId, userId: user._id, action: "settings_changed", data: { before, after } });
  res.json(after);
});
