import type { InviteRow, TeamMember } from "@paani/shared";
import { Router } from "express";
import { z } from "zod";
import { sendEmail } from "../lib/email";
import { ApiError, notFound } from "../lib/errors";
import { webUrl } from "../lib/links";
import { pushTo } from "../lib/push";
import { AuditLog, Invite, Membership, Report, ROLES, User, type MembershipDoc, type OrgDoc } from "../models";
import { createInvite } from "./account";
import { emailField, staff } from "./auth";
import { objectId } from "./public";
import { giveWaitingJobs, releaseJobs } from "./report-service";

// manage.ts is ko requireRole("org_owner", "manager") ke baad chalata hai
export const teamRouter = Router();

const cleanAreas = (org: OrgDoc, keys: string[]) => [...new Set(keys)].filter((k) => org.areas.some((a) => a.key === k));

teamRouter.get("/team", async (req, res) => {
  const { orgId, membership, org } = staff(req);
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [people, open, fixed, invites] = await Promise.all([
    Membership.find({ orgId, status: { $ne: "declined" } }).populate<{ userId: { fullName: string; email: string } }>("userId", "fullName email").sort({ _id: 1 }),
    Report.aggregate<{ _id: unknown; n: number }>([{ $match: { orgId, isOpen: true, assigneeId: { $ne: null } } }, { $group: { _id: "$assigneeId", n: { $sum: 1 } } }]),
    Report.aggregate<{ _id: unknown; n: number }>([{ $match: { orgId, isOpen: false, assigneeId: { $ne: null }, resolvedAt: { $gt: since } } }, { $group: { _id: "$assigneeId", n: { $sum: 1 } } }]),
    Invite.find({ orgId, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }),
  ]);
  const count = (rows: { _id: unknown; n: number }[], id: string) => rows.find((r) => String(r._id) === id)?.n ?? 0;
  const team: TeamMember[] = people.map((p) => ({
    id: p.id, name: p.userId.fullName, email: p.userId.email, role: p.role, areaKeys: cleanAreas(org, p.areaKeys), status: p.status, isAvailable: p.isAvailable,
    openJobs: count(open, p.id), fixed30: count(fixed, p.id), isMe: p.id === membership.id,
  }));
  const waiting: InviteRow[] = invites.map((i) => ({ id: i.id, email: i.email, role: i.role, areaKeys: i.areaKeys, expiresAt: i.expiresAt.toISOString() }));
  res.json({ team, invites: waiting });
});

// Manager sirf technicians ko, owner sab ko siwaye apne aap ke.
async function findMember(orgId: MembershipDoc["orgId"], id: unknown, actor: MembershipDoc) {
  const member = await Membership.findOne({ _id: objectId.parse(id), orgId });
  if (!member) throw notFound("This person");
  if (member._id.equals(actor._id)) throw new ApiError(400, "yourself", "You cannot change your own access.");
  if (member.role !== "technician" && actor.role !== "org_owner") throw new ApiError(403, "forbidden", "Only the owner can change a manager.");
  return member;
}

teamRouter.patch("/team/:id", async (req, res) => {
  const { org, orgId, membership: actor, user } = staff(req);
  const body = z
    .object({ status: z.enum(["active", "declined", "disabled"]).optional(), areaKeys: z.array(z.string()).max(50).optional() })
    .parse(req.body);
  const member = await findMember(orgId, req.params.id, actor);
  const before = { status: member.status, areaKeys: member.areaKeys };
  if (body.status === "declined" && member.status !== "pending") throw new ApiError(409, "changed", "This person is already in the team.");
  if (body.status) member.status = body.status;
  if (body.areaKeys) member.areaKeys = cleanAreas(org, body.areaKeys);
  await member.save();
  await AuditLog.create({ orgId, userId: user._id, action: "member_changed", data: { memberId: member._id, before, after: body } });

  if (member.role === "technician") {
    if (member.status !== "active") await releaseJobs(orgId, member._id);
    else await giveWaitingJobs(orgId, member.areaKeys);
  }
  if (before.status === "pending" && member.status === "active") {
    void pushTo(member.userId, "You are in the team", `${org.name} approved you. New jobs will show on this phone.`);
    const person = await User.findById(member.userId);
    if (person) void sendEmail(person.email, `You are in the ${org.name} team`, `Your manager approved you. Sign in here: ${webUrl(org)}/login`);
  }
  res.status(204).end();
});

teamRouter.post("/invites", async (req, res) => {
  const { org, orgId, membership: actor, user } = staff(req);
  const body = z.object({ email: emailField, role: z.enum(ROLES), areaKeys: z.array(z.string()).max(50).default([]) }).parse(req.body);
  if (body.role !== "technician" && actor.role !== "org_owner") throw new ApiError(403, "forbidden", "Only the owner can invite a manager.");
  const areaKeys = cleanAreas(org, body.areaKeys);
  if (body.role === "technician" && areaKeys.length === 0) throw new ApiError(400, "invalid", "Choose the area they cover.");
  const known = await User.findOne({ email: body.email });
  if (known && (await Membership.exists({ orgId, userId: known._id, status: { $in: ["active", "pending"] } }))) {
    throw new ApiError(409, "already_in", "This person is already in your team.");
  }
  const { invite, token } = await createInvite(orgId, { ...body, areaKeys });
  await AuditLog.create({ orgId, userId: user._id, action: "invited", data: { email: body.email, role: body.role } });
  const path = `/invite/${token}`;
  const emailed = await sendEmail(body.email, `Join ${org.name} on Paani Alert`, `Open this link to join. It works for 7 days.\n\n${webUrl(org)}${path}`);
  // Link sirf abhi aik dafa milta hai: database mein us ka hash hai
  res.status(201).json({ id: invite.id, path, emailed });
});

teamRouter.delete("/invites/:id", async (req, res) => {
  const { orgId, membership } = staff(req);
  const mine = membership.role === "org_owner" ? {} : { role: "technician" as const };
  const gone = await Invite.deleteOne({ _id: objectId.parse(req.params.id), orgId, ...mine });
  if (gone.deletedCount === 0) throw notFound("This invite");
  res.status(204).end();
});
