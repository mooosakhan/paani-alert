import { hasFeature } from "@paani/shared";
import { randomInt } from "node:crypto";
import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { config } from "../config";
import { hmac, randomToken, sha256 } from "../lib/crypto";
import { canEmail, sendEmail } from "../lib/email";
import { ApiError, isDuplicate, notFound } from "../lib/errors";
import { clientIp } from "../lib/ip";
import { limit } from "../lib/rate-limit";
import { EmailCode, Invite, Membership, Organization, Session, User, type OrgDoc, type Role } from "../models";
import { emailField, hashPassword, newPassword, passwordMatches, startSession } from "./auth";
import { findOrg, objectId } from "./public";
import { giveWaitingJobs, releaseJobs } from "./report-service";

const DAY = 86_400_000;
const CODE_MINUTES = 10;
const CODE_TRIES = 5;

const fullName = z.string("Enter your name.").trim().min(2, "Enter your name.").max(80, "The name is too long.");
export const accountRouter = Router();

// ---------- Invite ----------

// Wahi email dobara: purana link band, naya chale.
export async function createInvite(orgId: Types.ObjectId, input: { email: string; role: Role; areaKeys: string[] }) {
  const token = randomToken(24);
  const save = () =>
    Invite.findOneAndUpdate(
      { orgId, email: input.email },
      { role: input.role, areaKeys: input.areaKeys, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 7 * DAY) },
      { upsert: true, returnDocument: "after" },
    );
  const invite = await save().catch((error) => (isDuplicate(error) ? save() : Promise.reject(error)));
  return { invite: invite!, token };
}

async function findInvite(token: string) {
  // orgId ke baghair: link khud raaz hai aur sirf isi invite ko kholta hai
  const invite = /^[\w-]{32}$/.test(token)
    ? await Invite.findOne({ tokenHash: sha256(token), expiresAt: { $gt: new Date() } }).setOptions({ skipTenant: true })
    : null;
  const org = invite && (await Organization.findById(invite.orgId));
  if (!invite || !org) throw notFound("This invite");
  if (org.status === "suspended") throw new ApiError(403, "org_suspended", "This organization is paused.");
  return { invite, org };
}

accountRouter.get("/invites/:token", limit(15, 60), async (req, res) => {
  const { invite, org } = await findInvite(String(req.params.token));
  res.set("Cache-Control", "no-store").json({
    email: invite.email, role: invite.role, orgName: org.name, brandColor: org.brandColor, hasAccount: !!(await User.exists({ email: invite.email })),
  });
});

accountRouter.post("/invites/:token/accept", limit(15, 20), async (req, res) => {
  const { invite, org } = await findInvite(String(req.params.token));
  const body = z.object({ fullName: fullName.optional(), password: z.string("Enter your password.").max(200) }).parse(req.body);

  let user = await User.findOne({ email: invite.email });
  if (user) {
    // Pehle se account hai: link kisi aur ke haath lage to bhi woh is account mein na ghus sake
    if (!(await passwordMatches(user._id, body.password))) throw new ApiError(401, "wrong_login", "The password is not right.");
  } else {
    newPassword.parse(body.password);
    user = await User.create({ email: invite.email, fullName: fullName.parse(body.fullName), passwordHash: await hashPassword(body.password) });
  }
  // Aik link aik dafa. Do dafa aik sath dabe to doosra yahan ruk jaye.
  const used = await Invite.deleteOne({ _id: invite._id, orgId: org._id, tokenHash: invite.tokenHash });
  if (used.deletedCount === 0) throw notFound("This invite");
  const membership = (await Membership.findOneAndUpdate(
    { orgId: org._id, userId: user._id },
    { role: invite.role, areaKeys: invite.areaKeys, status: "active", isAvailable: true },
    { upsert: true, returnDocument: "after" },
  ))!;
  // Is area ka intezar karta kaam foran mil jaye. Technician manager ban gaya ho to us ka kaam kisi aur ko.
  if (membership.role === "technician") await giveWaitingJobs(org._id, membership.areaKeys);
  else await releaseJobs(org._id, membership._id);
  await startSession(req, res, { user, membership, org });
});

// ---------- Email code ----------

const codeHash = (id: string, code: string) => hmac(config.JWT_SECRET, `code.${id}.${code}`);

async function newCode(purpose: "signup" | "reset", email: string, data: object, reallySend: boolean, subject: string) {
  const _id = new Types.ObjectId();
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  await EmailCode.create({ _id, purpose, email, data, codeHash: codeHash(_id.toString(), code), expiresAt: new Date(Date.now() + CODE_MINUTES * 60_000) });
  // Jawab ka intezar nahi: warna waqt se pata chal jaye ke yeh email maujood hai ya nahi
  if (reallySend) void sendEmail(email, subject, `Your code is ${code}. It works for ${CODE_MINUTES} minutes.\n\nIf you did not ask for this, ignore this email.`);
  return _id.toString();
}

const codeBody = z.object({ id: objectId, code: z.string("Enter the code.").trim().regex(/^\d{6}$/, "Enter the 6 numbers from the email.") });

async function useCode(purpose: "signup" | "reset", input: z.infer<typeof codeBody>) {
  const wrong = new ApiError(400, "wrong_code", "The code is not right, or it has expired.");
  // Ginti pehle barhti hai, is liye aik sath hazar koshishon se bhi 5 se zyada nahi milti
  const row = await EmailCode.findOneAndUpdate(
    { _id: input.id, purpose, attempts: { $lt: CODE_TRIES }, expiresAt: { $gt: new Date() } },
    { $inc: { attempts: 1 } },
  );
  if (!row || row.codeHash !== codeHash(input.id, input.code)) throw wrong;
  const mine = await EmailCode.deleteOne({ _id: row._id });
  if (mine.deletedCount === 0) throw wrong;
  return row;
}

function mustEmail() {
  if (!canEmail()) throw new ApiError(503, "no_email", "We cannot send emails yet. Ask your manager for an invite link.");
}
const perEmail = limit(60, 6, (req) => `${clientIp(req)}|${String(req.body?.email).toLowerCase()}`);

// ---------- Technician sign up ----------

const mustAllowSignup = (org: OrgDoc) => {
  if (!hasFeature(org, "techSignup") || org.status === "suspended") throw new ApiError(403, "feature_off", "Ask your manager for an invite link.");
};

accountRouter.post("/signup", limit(60, 30), perEmail, async (req, res) => {
  const body = z
    .object({ orgSlug: z.string().max(253), fullName, email: emailField, password: newPassword, areaKeys: z.array(z.string()).min(1, "Choose the area you cover.").max(50) })
    .parse(req.body);
  const org = await findOrg(body.orgSlug);
  mustAllowSignup(org);
  mustEmail();
  const areaKeys = body.areaKeys.filter((k) => org.areas.some((a) => a.key === k));
  if (areaKeys.length === 0) throw new ApiError(400, "invalid", "Choose the area you cover.");
  const data = { orgId: org.id, fullName: body.fullName, passwordHash: await hashPassword(body.password), areaKeys };
  res.status(201).json({ id: await newCode("signup", body.email, data, true, `Your ${org.name} code`) });
});

accountRouter.post("/verify-email", limit(15, 40), async (req, res) => {
  const row = await useCode("signup", codeBody.parse(req.body));
  const { orgId, fullName, passwordHash, areaKeys } = row.data as { orgId: string; fullName: string; passwordHash: string; areaKeys: string[] };
  const org = await Organization.findById(orgId);
  if (!org) throw notFound("This organization");
  mustAllowSignup(org);
  // Pehle se account ho to us ka password aur naam wahi rehta hai
  const user = (await User.findOne({ email: row.email })) ?? (await User.create({ email: row.email, fullName, passwordHash }));
  const ask = () => Membership.create({ orgId: org._id, userId: user._id, role: "technician", areaKeys, status: "pending" });
  const existing = await Membership.findOne({ orgId: org._id, userId: user._id });
  if (existing?.status === "declined") {
    await Membership.updateOne({ _id: existing._id, orgId: org._id }, { status: "pending", role: "technician", areaKeys });
  }
  const membership = existing ? (await Membership.findOne({ _id: existing._id, orgId: org._id }))! : await ask();
  await startSession(req, res, { user, membership, org });
});

// ---------- Password bhool gaye ----------

accountRouter.post("/forgot", limit(60, 30), perEmail, async (req, res) => {
  const { email } = z.object({ email: emailField }).parse(req.body);
  mustEmail();
  // Email maujood ho ya na ho, jawab aik jaisa
  const user = await User.findOne({ email });
  res.status(201).json({ id: await newCode("reset", email, {}, !!user, "Your Paani Alert code") });
});

accountRouter.post("/reset", limit(15, 40), async (req, res) => {
  const { password } = z.object({ password: newPassword }).parse(req.body);
  const row = await useCode("reset", codeBody.parse(req.body));
  const user = await User.findOneAndUpdate({ email: row.email }, { passwordHash: await hashPassword(password) });
  if (user) await Session.deleteMany({ userId: user._id }); // purane sab phone aur laptop bahar
  res.status(204).end();
});
