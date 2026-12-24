import { Router } from "express";
import { z } from "zod";
import { notFound } from "../lib/errors";
import { Asset, Membership, Report, ReportEvent, ReportFollower, type ReportDoc } from "../models";
import { requireRole, staff } from "./auth";
import { photoUpload, photoUrl, savePhoto } from "./photos";
import { objectId } from "./public";
import { assignReport, resolveReport } from "./report-service";

// Is file ki har query mein orgId token se aata hai: staff(req).orgId

const resolveBody = z.object({
  photoId: objectId.optional(),
  answerText: z.string().trim().min(1, "Write an answer first.").max(500, "Keep the answer under 500 characters.").optional(),
});

const reportView = (r: ReportDoc) => ({
  id: r.id, assetId: String(r.assetId), kind: r.kind, areaKey: r.areaKey, problemKey: r.problemKey, problemTitle: r.problemTitle,
  targetHours: r.targetHours, closeWith: r.closeWith, status: r.status, isOpen: r.isOpen,
  assigneeId: r.assigneeId ? String(r.assigneeId) : null,
  affected: r.affectedCount, works: r.worksCount, reopenCount: r.reopenCount, isSample: r.isSample,
  createdAt: r.createdAt, assignedAt: r.assignedAt, dueAt: r.dueAt, resolvedAt: r.resolvedAt,
  photoUrl: photoUrl(r.photoId), resolvePhotoUrl: photoUrl(r.resolvePhotoId), answerText: r.answerText,
});

// ---------- Manager ----------

export const manageRouter = Router();
manageRouter.use(...requireRole("org_owner", "manager"));

manageRouter.get("/reports", async (req, res) => {
  const isOpen = req.query.open !== "false";
  const reports = await Report.find({ orgId: staff(req).orgId, isOpen }).sort(isOpen ? { dueAt: 1 } : { resolvedAt: -1 }).limit(200);
  res.json({ now: new Date(), reports: reports.map(reportView) });
});

manageRouter.get("/reports/:id", async (req, res) => {
  const { orgId } = staff(req);
  const _id = objectId.parse(req.params.id);
  const report = await Report.findOne({ _id, orgId });
  if (!report) throw notFound("This report");
  const [events, followers] = await Promise.all([
    ReportEvent.find({ orgId, reportId: _id }).sort({ createdAt: 1 }),
    ReportFollower.find({ orgId, reportId: _id, $or: [{ note: { $ne: null } }, { where: { $ne: null } }] }).sort({ createdAt: 1 }).limit(50),
  ]);
  res.json({
    now: new Date(),
    report: reportView(report),
    events: events.map((e) => ({ type: e.type, at: e.createdAt, data: e.data })),
    notes: followers.map((f) => ({ note: f.note, where: f.where, at: f.createdAt })),
  });
});

manageRouter.post("/reports/:id/assign", async (req, res) => {
  const { assigneeId } = z.object({ assigneeId: objectId }).parse(req.body);
  const { orgId, membership } = staff(req);
  res.json({ report: reportView(await assignReport(orgId, objectId.parse(req.params.id), assigneeId, membership)) });
});

manageRouter.post("/photos", photoUpload, async (req, res) => {
  const { orgId, membership } = staff(req);
  res.status(201).json({ id: await savePhoto(req, orgId, "resolve", membership._id) });
});

manageRouter.post("/reports/:id/resolve", async (req, res) => {
  const { orgId, membership } = staff(req);
  res.json({ report: reportView(await resolveReport(orgId, objectId.parse(req.params.id), membership, resolveBody.parse(req.body))) });
});

manageRouter.get("/assets", async (req, res) => {
  const assets = await Asset.find({ orgId: staff(req).orgId }).sort({ code: 1 });
  res.json({ assets: assets.map((a) => ({ id: a.id, code: a.code, name: a.name, kind: a.kind, areaKey: a.areaKey, isActive: a.isActive })) });
});

manageRouter.get("/team", async (req, res) => {
  const people = await Membership.find({ orgId: staff(req).orgId }).populate<{ userId: { fullName: string } }>("userId", "fullName").sort({ _id: 1 });
  res.json({
    team: people.map((p) => ({ id: p.id, name: p.userId.fullName, role: p.role, areaKeys: p.areaKeys, status: p.status, isAvailable: p.isAvailable })),
  });
});

// ---------- Technician ----------

export const techRouter = Router();
techRouter.use(...requireRole("technician"));

techRouter.get("/jobs", async (req, res) => {
  const { orgId, membership } = staff(req);
  const jobs = await Report.find({ orgId, assigneeId: membership._id, isOpen: true }).sort({ dueAt: 1 });
  res.json({ now: new Date(), jobs: jobs.map(reportView) });
});

techRouter.get("/jobs/:id", async (req, res) => {
  const { orgId, membership } = staff(req);
  const job = await Report.findOne({ _id: objectId.parse(req.params.id), orgId, assigneeId: membership._id });
  if (!job) throw notFound("This job");
  res.json({ now: new Date(), job: reportView(job) });
});

techRouter.post("/photos", photoUpload, async (req, res) => {
  const { orgId, membership } = staff(req);
  res.status(201).json({ id: await savePhoto(req, orgId, "resolve", membership._id) });
});

techRouter.post("/jobs/:id/resolve", async (req, res) => {
  const { orgId, membership } = staff(req);
  res.json({ job: reportView(await resolveReport(orgId, objectId.parse(req.params.id), membership, resolveBody.parse(req.body))) });
});
