import { FEATURE_KEYS, KINDS, onFeatures, possibleFeatures, PRESET_PROBLEMS, type PlatformOrg } from "@paani/shared";
import { Router } from "express";
import { z } from "zod";
import { sendEmail } from "../lib/email";
import { ApiError, isDuplicate, notFound } from "../lib/errors";
import { webUrl } from "../lib/links";
import { Asset, AuditLog, Membership, Organization, Report, type OrgDoc } from "../models";
import { createInvite } from "./account";
import { emailField, requirePlatformOwner } from "./auth";
import { colorField, featureList, mergeProblems, nameField, problemsField, settingsView } from "./org";
import { objectId } from "./public";

// Super admin: organizations banana aur ginti dekhna. Photo, note, phone ya kisi ka naam yahan se nahi nikalta.
export const platformRouter = Router();
platformRouter.use(...requirePlatformOwner);

const slugField = z.string("Add a short address.").trim().toLowerCase().regex(/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])$/, "Use small letters, numbers and - in the address.");
const domainField = z
  .string().trim().toLowerCase().max(253)
  .regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/, "Write the web address like water.example.com.")
  .refine((d) => !d.endsWith(".vercel.app"), "Leave the web address empty to use the Paani Alert one.")
  .nullable();

type Counts = { _id: unknown; n: number };
async function rows(orgs: OrgDoc[]): Promise<PlatformOrg[]> {
  const now = new Date();
  const [assets, open, late, owners] = await Promise.all([
    Asset.aggregate<Counts>([{ $match: { isActive: true } }, { $group: { _id: "$orgId", n: { $sum: 1 } } }]).option({ skipTenant: true } as never),
    Report.aggregate<Counts>([{ $match: { isOpen: true } }, { $group: { _id: "$orgId", n: { $sum: 1 } } }]).option({ skipTenant: true } as never),
    Report.aggregate<Counts>([{ $match: { isOpen: true, dueAt: { $lt: now } } }, { $group: { _id: "$orgId", n: { $sum: 1 } } }]).option({ skipTenant: true } as never),
    Membership.distinct("orgId", { role: "org_owner", status: "active" }).setOptions({ skipTenant: true }),
  ]);
  const count = (list: Counts[], org: OrgDoc) => list.find((c) => String(c._id) === org.id)?.n ?? 0;
  const owned = new Set(owners.map(String));
  return orgs.map((o) => ({
    id: o.id, slug: o.slug, name: o.name, domain: o.domains[0] ?? null, brandColor: o.brandColor, kinds: [...o.kinds], status: o.status,
    featuresOn: onFeatures(o).length, featuresTotal: possibleFeatures(o.kinds).length,
    assets: count(assets, o), open: count(open, o), late: count(late, o), hasOwner: owned.has(o.id),
  }));
}

async function find(id: unknown) {
  const org = await Organization.findById(objectId.parse(id));
  if (!org) throw notFound("This organization");
  return org;
}
const taken = (error: unknown): never => {
  if (isDuplicate(error)) throw new ApiError(409, "address_used", "Another organization already uses this address.");
  throw error;
};

platformRouter.get("/orgs", async (_req, res) => {
  res.json({ orgs: await rows(await Organization.find().sort({ createdAt: 1 })) });
});

platformRouter.get("/orgs/:id", async (req, res) => {
  const org = await find(req.params.id);
  res.json({ org: (await rows([org]))[0], settings: settingsView(org) });
});

async function inviteOwner(org: OrgDoc, email: string, userId: OrgDoc["_id"]) {
  const { token } = await createInvite(org._id, { email, role: "org_owner", areaKeys: [] });
  await AuditLog.create({ orgId: org._id, userId, action: "owner_invited", data: { email } });
  const path = `/invite/${token}`;
  const emailed = await sendEmail(email, `Set up ${org.name} on Paani Alert`, `Open this link to choose your password. It works for 7 days.\n\n${webUrl(org)}${path}`);
  return { path, emailed };
}

platformRouter.post("/orgs", async (req, res) => {
  const body = z
    .object({
      name: nameField, slug: slugField, domain: domainField.default(null), brandColor: colorField, kinds: z.array(z.enum(KINDS)).min(1, "Choose what they look after."),
      features: featureList.optional(), problems: problemsField.optional(), ownerEmail: emailField,
    })
    .parse(req.body);
  const kinds = [...new Set(body.kinds)];
  const possible: string[] = possibleFeatures(kinds);
  const allowed = body.features ? body.features.filter((f) => possible.includes(f)) : possible;
  const preset = kinds.flatMap((k) => PRESET_PROBLEMS[k]);
  const org = new Organization({
    name: body.name, slug: body.slug, domains: body.domain ? [body.domain] : [], brandColor: body.brandColor, kinds, allowedFeatures: allowed, features: allowed, problems: preset,
  });
  if (body.problems) org.set("problems", mergeProblems(org, body.problems));
  await org.save().catch(taken);
  const invite = await inviteOwner(org, body.ownerEmail, req.auth!.user._id);
  res.status(201).json({ org: (await rows([org]))[0], invite });
});

platformRouter.patch("/orgs/:id", async (req, res) => {
  const org = await find(req.params.id);
  const body = z
    .object({ name: nameField.optional(), brandColor: colorField.optional(), domain: domainField.optional(), allowedFeatures: featureList.optional(), problems: problemsField.optional() })
    .parse(req.body);
  const before = settingsView(org);
  if (body.name) org.name = body.name;
  if (body.brandColor) org.brandColor = body.brandColor;
  // Pehla domain badalta hai, baqi (purane address) chalte rahte hain: lagi hui plates band na hon
  if (body.domain !== undefined && body.domain !== (org.domains[0] ?? null)) {
    if (!body.domain) throw new ApiError(400, "invalid", "Their plates already use this web address. Change it, do not empty it.");
    org.domains = [body.domain, ...org.domains.filter((d) => d !== body.domain)];
  }
  if (body.allowedFeatures) {
    const next = body.allowedFeatures.filter((f) => (possibleFeatures(org.kinds) as string[]).includes(f));
    const added = next.filter((f) => !org.allowedFeatures.includes(f));
    org.allowedFeatures = next;
    // Nayi ijazat khud on, magar jo owner ne band ki thi woh band hi rahe
    org.features = FEATURE_KEYS.filter((f) => next.includes(f) && (org.features.includes(f) || added.includes(f)));
  }
  if (body.problems) org.set("problems", mergeProblems(org, body.problems));
  await org.save().catch(taken);
  await AuditLog.create({ orgId: org._id, userId: req.auth!.user._id, action: "platform_changed", data: { before, after: settingsView(org) } });
  res.json({ org: (await rows([org]))[0], settings: settingsView(org) });
});

platformRouter.post("/orgs/:id/owner-invite", async (req, res) => {
  const { email } = z.object({ email: emailField }).parse(req.body);
  res.status(201).json(await inviteOwner(await find(req.params.id), email, req.auth!.user._id));
});

// Rokne se staff login aur nayi reports band. Purane tracking link chalte rehte hain.
for (const [path, status] of [["suspend", "suspended"], ["activate", "active"]] as const) {
  platformRouter.post(`/orgs/:id/${path}`, async (req, res) => {
    const org = await find(req.params.id);
    await Organization.updateOne({ _id: org._id }, { status });
    await AuditLog.create({ orgId: org._id, userId: req.auth!.user._id, action: path, data: { before: org.status } });
    res.status(204).end();
  });
}
