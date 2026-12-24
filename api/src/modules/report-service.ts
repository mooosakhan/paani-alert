import { formatHours, type HelpReason } from "@paani/shared";
import { Types } from "mongoose";
import { randomToken } from "../lib/crypto";
import { hasSmtp, sendEmail } from "../lib/email";
import { ApiError, isDuplicate, notFound } from "../lib/errors";
import { webUrl } from "../lib/links";
import { pushTo } from "../lib/push";
import {
  Asset, Membership, Organization, Photo, Report, ReportEvent, ReportFollower,
  type AssetDoc, type MembershipDoc, type OrgDoc, type ReportDoc,
} from "../models";

const HOUR = 3_600_000;
type Id = Types.ObjectId;

const logEvent = (report: ReportDoc, type: "created" | "assigned" | "resolved" | "reopened" | "help" | "part_sent", actorId: Id | null, data = {}) =>
  ReportEvent.create({ orgId: report.orgId, reportId: report._id, type, actorId, data });

// ---------- Photo ----------

// Photo isi organization ki aur abhi tak kisi report mein na lagi ho.
async function attachPhoto(orgId: Id, photoId: string | undefined, purpose: "report" | "resolve", uploadedBy: Id | null = null) {
  if (!photoId) return null;
  const photo = await Photo.findOneAndUpdate(
    { _id: photoId, orgId, purpose, state: "temp", ...(uploadedBy && { uploadedBy }) },
    { state: "attached" },
  );
  if (!photo) throw new ApiError(400, "photo_gone", "The photo was not saved. Please add it again.");
  return photo._id;
}
const releasePhoto = async (orgId: Id, photoId: Id | null) => {
  if (photoId) await Photo.updateOne({ _id: photoId, orgId }, { state: "temp" });
};

// ---------- Ginti ----------

type Who = { deviceId: string; note?: string; where?: string };

// Aik phone aik dafa. Ginti rows se nikalti hai, is liye dobara bhejne se nahi barhti.
async function follow(report: ReportDoc, who: Who) {
  const { orgId, _id: reportId } = report;
  const set = { isAffected: true, ...(who.note && { note: who.note }), ...(who.where && { where: who.where }) };
  const upsert = () => ReportFollower.updateOne({ orgId, reportId, deviceId: who.deviceId }, { $set: set }, { upsert: true });
  await upsert().catch((error) => (isDuplicate(error) ? upsert() : Promise.reject(error)));
  const affected = await ReportFollower.countDocuments({ orgId, reportId, isAffected: true });
  await Report.updateOne({ _id: reportId, orgId }, { $max: { affectedCount: affected } });
}

// ---------- Kaun theek karega ----------

export async function pickAssignee(orgId: Id, areaKey: string): Promise<Id | null> {
  const people = await Membership.find({ orgId, role: "technician", status: "active", isAvailable: true, areaKeys: areaKey }).sort({ _id: 1 });
  if (people.length === 0) return null;
  const busy = await Report.aggregate<{ _id: Id; open: number }>([
    { $match: { orgId, isOpen: true, assigneeId: { $in: people.map((p) => p._id) } } },
    { $group: { _id: "$assigneeId", open: { $sum: 1 } } },
  ]);
  const open = new Map(busy.map((b) => [String(b._id), b.open]));
  return people.reduce((best, p) => ((open.get(p.id) ?? 0) < (open.get(best.id) ?? 0) ? p : best))._id;
}

// ---------- Khabar ----------

// Report ka kaam in par nahi rukta: "void tellManagers(...)". Dono apni ghalti khud log karte hain.
async function tellAssignee(report: ReportDoc, title = `New job: ${report.problemTitle}`) {
  try {
    const person = await Membership.findOne({ _id: report.assigneeId, orgId: report.orgId });
    const asset = await Asset.findOne({ _id: report.assetId, orgId: report.orgId });
    if (!person || !asset) return;
    const left = report.dueAt.getTime() - Date.now();
    await pushTo(person.userId, title, `${asset.name}. ${left > 0 ? `${formatHours(left)} left` : `${formatHours(-left)} late`}.`, { jobId: report.id });
  } catch (error) {
    console.error("notify failed", error);
  }
}

async function tellManagers(report: ReportDoc, why: string) {
  try {
    if (!hasSmtp) return; // dashboard par to nazar aata hi hai
    const [org, asset, managers] = await Promise.all([
      Organization.findById(report.orgId),
      Asset.findOne({ _id: report.assetId, orgId: report.orgId }),
      Membership.find({ orgId: report.orgId, role: "manager", status: "active" }).populate<{ userId: { email: string } }>("userId", "email"),
    ]);
    if (!org || !asset) return;
    const text = `${report.problemTitle} at ${asset.name}: ${why}.\n\n${webUrl(org)}/dashboard/reports/${report.id}`;
    await Promise.all(managers.map((m) => sendEmail(m.userId.email, `${asset.name}: ${why}`, text)));
  } catch (error) {
    console.error("notify failed", error);
  }
}

// 24 ghante baqi (sirf lambe target par) aur waqt guzarne par, har aik sirf aik dafa. server.ts har 5 minute mein chalata hai.
export async function sendReminders(now = Date.now()) {
  const due = (tag: string, dueAt: object, extra = {}) =>
    Report.find({ isOpen: true, assigneeId: { $ne: null }, reminded: { $ne: tag }, dueAt, ...extra }).setOptions({ skipTenant: true }).limit(100);
  const soon = await due("soon", { $gt: new Date(now), $lt: new Date(now + 24 * HOUR) }, { targetHours: { $gt: 24 } });
  const late = await due("late", { $lte: new Date(now) });
  for (const [tag, title, list] of [["soon", "24 hours left", soon], ["late", "This repair is late", late]] as const) {
    for (const report of list) {
      const mine = await Report.updateOne({ _id: report._id, orgId: report.orgId, reminded: { $ne: tag } }, { $addToSet: { reminded: tag } });
      if (mine.modifiedCount) await tellAssignee(report, `${title}: ${report.problemTitle}`);
    }
  }
}

// ---------- Report bhejna ----------

const openReport = (orgId: Id, assetId: Id, problemKey: string) =>
  Report.findOne({ orgId, assetId, problemKey, isOpen: true });

async function join(report: ReportDoc, who: Who, photoId?: string) {
  if (photoId && !report.photoId) {
    // Pehli report baghair photo ke thi to yeh photo us mein lag jaye.
    const id = await attachPhoto(report.orgId, photoId, "report");
    const added = await Report.updateOne({ _id: report._id, orgId: report.orgId, photoId: null }, { photoId: id });
    if (added.modifiedCount === 0) await releasePhoto(report.orgId, id);
  }
  await follow(report, who);
  return { token: report.trackingToken, merged: true };
}

export async function submitReport(org: OrgDoc, asset: AssetDoc, input: Who & { problemKey: string; photoId?: string }) {
  const orgId = org._id;
  const problem = org.problems.find((p) => p.key === input.problemKey && p.kind === asset.kind && p.isOn);
  if (!problem) throw new ApiError(400, "invalid", "Choose what is wrong.");

  const existing = await openReport(orgId, asset._id, problem.key);
  if (existing) return join(existing, input, input.photoId);

  let photoId: Id | null = null;
  const managerOnly = problem.routing === "manager_only";
  const assigneeId = !managerOnly ? await pickAssignee(orgId, asset.areaKey) : null;
  const now = new Date();
  let report: ReportDoc;
  try {
    photoId = await attachPhoto(orgId, input.photoId, "report");
    report = await Report.create({
      orgId,
      assetId: asset._id,
      kind: asset.kind,
      areaKey: asset.areaKey,
      problemKey: problem.key,
      problemTitle: problem.title,
      targetHours: problem.targetHours,
      closeWith: problem.closeWith,
      isUnsafe: problem.isUnsafe,
      photoId,
      status: assigneeId ? "assigned" : "new",
      isOpen: true,
      assigneeId,
      assignedAt: assigneeId ? now : null,
      needsManager: managerOnly,
      dueAt: new Date(now.getTime() + problem.targetHours * HOUR),
      trackingToken: randomToken(),
      isSample: asset.isSample,
    });
  } catch (error) {
    await releasePhoto(orgId, photoId);
    if (!isDuplicate(error) && !(error instanceof ApiError)) throw error;
    // Isi lamhe wahi report pehle pahunch gayi (kisi aur ki, ya isi phone ki dobara koshish): us mein jur jao.
    const winner = await openReport(orgId, asset._id, problem.key);
    if (!winner) throw error;
    return join(winner, input, input.photoId);
  }
  await follow(report, input);
  await logEvent(report, "created", null);
  if (assigneeId) await logEvent(report, "assigned", null, { assigneeId, auto: true });
  void (assigneeId ? tellAssignee(report) : tellManagers(report, "nobody has it yet"));
  return { token: report.trackingToken, merged: false };
}

export async function meToo(orgId: Id, reportId: string, who: Who) {
  const report = await Report.findOne({ _id: reportId, orgId, isOpen: true });
  if (!report) throw new ApiError(409, "already_closed", "This report was just closed. Please send a new one.");
  return join(report, who);
}

// ---------- Theek hone ke baad ----------

export async function confirmWorks(report: ReportDoc, deviceId: string) {
  if (report.isOpen) throw new ApiError(409, "still_open", "This repair is not finished yet.");
  const { orgId, _id: reportId } = report;
  await ReportFollower.updateOne({ orgId, reportId, deviceId }, { $set: { works: true } }, { upsert: true });
  const works = await ReportFollower.countDocuments({ orgId, reportId, works: true });
  await Report.updateOne({ _id: reportId, orgId, isOpen: false }, { worksCount: works });
}

// Wahi report, wahi pehli deadline: poora intezar gina jaye. Agla banda manager khud chunta hai.
export async function reopenReport(report: ReportDoc, input: Who & { reason: string; photoId?: string }) {
  const { orgId, _id } = report;
  if (report.isOpen) return join(report, input); // kisi aur ne pehle hi khol di
  const newer = await openReport(orgId, report.assetId, report.problemKey);
  if (newer) return join(newer, input, input.photoId);

  const photoId = await attachPhoto(orgId, input.photoId, "report");
  try {
    const reopened = await Report.findOneAndUpdate(
      { _id, orgId, isOpen: false },
      {
        $set: {
          isOpen: true, status: "new", assigneeId: null, assignedAt: null, resolvedAt: null,
          resolvePhotoId: null, answerText: null, worksCount: 0,
          needsManager: true, help: null, ...(photoId && { photoId }),
        },
        $inc: { reopenCount: 1 },
      },
      { returnDocument: "after" },
    );
    if (!reopened) {
      await releasePhoto(orgId, photoId);
      return join(report, input);
    }
    await ReportFollower.updateMany({ orgId, reportId: _id }, { works: false });
    await follow(reopened, input);
    // Purani repair ka record timeline mein rahe
    await logEvent(reopened, "reopened", null, {
      reason: input.reason, wasAssignedTo: report.assigneeId, resolvedAt: report.resolvedAt, photoId: report.photoId,
      resolvePhotoId: report.resolvePhotoId, answerText: report.answerText,
    });
    void tellManagers(reopened, "someone says it is still broken");
    return { token: report.trackingToken, merged: false };
  } catch (error) {
    if (!isDuplicate(error)) throw error;
    await releasePhoto(orgId, photoId);
    const winner = await openReport(orgId, report.assetId, report.problemKey);
    if (!winner) throw error;
    return join(winner, input, input.photoId);
  }
}

// ---------- Staff ----------

export async function assignReport(orgId: Id, reportId: string, assigneeId: string, actor: MembershipDoc) {
  const person = await Membership.findOne({ _id: assigneeId, orgId, role: "technician", status: "active" });
  if (!person) throw notFound("This technician");
  const before = await Report.findOne({ _id: reportId, orgId, isOpen: true });
  if (!before) throw notFound("This open report");
  // Part chahiye tha to naye bande ko bhi pata rahe. "Available nahi" purane bande ki baat thi.
  const keepHelp = before.help && before.help.reason !== "unavailable";
  const report = await Report.findOneAndUpdate(
    { _id: reportId, orgId, isOpen: true },
    { status: "assigned", assigneeId: person._id, assignedAt: new Date(), needsManager: false, ...(!keepHelp && { help: null }) },
    { returnDocument: "after" },
  );
  if (!report) throw notFound("This open report");
  await logEvent(report, "assigned", actor._id, { assigneeId: person._id, auto: false });
  void tellAssignee(report);
  return report;
}

export async function askHelp(orgId: Id, reportId: string, actor: MembershipDoc, input: { reason: HelpReason; note: string }) {
  const leaving = input.reason === "unavailable";
  const report = await Report.findOneAndUpdate(
    { _id: reportId, orgId, assigneeId: actor._id, isOpen: true },
    {
      help: { reason: input.reason, note: input.note, at: new Date(), byId: actor._id, partSentAt: null },
      needsManager: leaving,
      ...(leaving && { status: "new", assigneeId: null, assignedAt: null }),
    },
    { returnDocument: "after" },
  );
  if (!report) throw notFound("This job");
  await logEvent(report, "help", actor._id, { reason: input.reason, note: input.note });
  void tellManagers(report, { part: "the technician needs a part", unavailable: "the technician is not available", bigger: "it needs a bigger repair" }[input.reason]);
  return report;
}

export async function partSent(orgId: Id, reportId: string, actor: MembershipDoc) {
  const report = await Report.findOneAndUpdate(
    { _id: reportId, orgId, isOpen: true, "help.reason": { $in: ["part", "bigger"] }, "help.partSentAt": null, assigneeId: { $ne: null } },
    { "help.partSentAt": new Date() },
    { returnDocument: "after" },
  );
  if (!report) throw new ApiError(409, "changed", "This report was just changed. Open it again.");
  await logEvent(report, "part_sent", actor._id);
  void tellAssignee(report, "Help is on its way");
  return report;
}

// Naya technician approve hua, ya wapas aaya: us ke ilaqe mein jo khud janay wala kaam ruka hai woh usay mile.
export async function giveWaitingJobs(orgId: Id, areaKeys: string[]) {
  const waiting = await Report.find({ orgId, isOpen: true, status: "new", needsManager: false, areaKey: { $in: areaKeys } }).sort({ dueAt: 1 });
  for (const w of waiting) {
    const assigneeId = await pickAssignee(orgId, w.areaKey);
    if (!assigneeId) continue;
    const report = await Report.findOneAndUpdate(
      { _id: w._id, orgId, isOpen: true, status: "new", needsManager: false },
      { status: "assigned", assigneeId, assignedAt: new Date() },
      { returnDocument: "after" },
    );
    if (!report) continue;
    await logEvent(report, "assigned", null, { assigneeId, auto: true });
    void tellAssignee(report);
  }
}

// Technician hata diya gaya: us ka khula kaam kisi aur ko, warna manager ke paas.
export async function releaseJobs(orgId: Id, membershipId: Id) {
  const open = await Report.find({ orgId, assigneeId: membershipId, isOpen: true });
  await Report.updateMany({ orgId, assigneeId: membershipId, isOpen: true }, { status: "new", assigneeId: null, assignedAt: null });
  if (open.length) await giveWaitingJobs(orgId, [...new Set(open.map((r) => r.areaKey))]);
}

export async function resolveReport(orgId: Id, reportId: string, actor: MembershipDoc, input: { photoId?: string; answerText?: string }) {
  // Technician sirf apna kaam band kar sakta hai, manager koi bhi.
  const mine = actor.role === "technician" ? { assigneeId: actor._id } : {};
  const report = await Report.findOne({ _id: reportId, orgId, ...mine });
  if (!report) throw notFound("This report");
  if (!report.isOpen) {
    // Kamzor internet par wahi button dobara: pehli dafa ho chuka hai.
    if (input.photoId && String(report.resolvePhotoId) === input.photoId) return report;
    throw new ApiError(409, "already_closed", "This report is already closed.");
  }
  if (report.closeWith === "photo" && !input.photoId) throw new ApiError(400, "photo_needed", "Add a photo of the repair first.");
  if (report.closeWith === "answer" && !input.answerText) throw new ApiError(400, "answer_needed", "Write an answer first.");

  const photoId = await attachPhoto(orgId, input.photoId, "resolve", actor._id);
  const done = await Report.findOneAndUpdate(
    { _id: report._id, orgId, isOpen: true, ...mine },
    { isOpen: false, status: "resolved", resolvedAt: new Date(), resolvePhotoId: photoId, answerText: input.answerText ?? null, needsManager: false, help: null },
    { returnDocument: "after" },
  );
  if (!done) {
    await releasePhoto(orgId, photoId);
    throw new ApiError(409, "already_closed", "This report was just changed. Open it again.");
  }
  await logEvent(done, "resolved", actor._id);
  return done;
}

// ---------- Scan ke waqt ----------

export async function lastRepairHours(orgId: Id, assetId: Id) {
  const last = await Report.findOne({ orgId, assetId, isOpen: false, resolvedAt: { $ne: null } }).sort({ resolvedAt: -1 });
  if (!last) return null;
  return Math.max(1, Math.round((last.resolvedAt!.getTime() - last.createdAt.getTime()) / HOUR));
}

// Ganda pani ho to sab se qareeb woh point jis par koi khuli report nahi.
export async function nearestSafeAsset(orgId: Id, asset: AssetDoc) {
  if (!asset.location) return null;
  const near = await Asset.find({
    orgId, kind: asset.kind, isActive: true, _id: { $ne: asset._id },
    ...(!asset.isSample && { isSample: false }), // asli jagah se kisi ko farzi point par na bhejein
    location: { $near: { $geometry: { type: "Point", coordinates: asset.location.coordinates } } },
  }).limit(20);
  const broken = await Report.distinct("assetId", { orgId, isOpen: true, assetId: { $in: near.map((a) => a._id) } });
  const bad = new Set(broken.map(String));
  return near.find((a) => !bad.has(a.id)) ?? null;
}
