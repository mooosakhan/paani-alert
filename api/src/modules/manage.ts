import type { Insights, Overview, ReportDetail } from "@paani/shared";
import { Router } from "express";
import { z } from "zod";
import { notFound } from "../lib/errors";
import { Asset, Membership, Report, ReportEvent, ReportFollower, type ReportDoc } from "../models";
import { assetsRouter } from "./assets";
import { requireRole, staff } from "./auth";
import { photoUpload, savePhoto } from "./photos";
import { objectId } from "./public";
import { assignReport, partSent, resolveReport } from "./report-service";
import { manageRequestsRouter } from "./requests";
import { teamRouter } from "./team";
import { resolveBody } from "./tech";
import { mapPins, memberNames, staffReport, staffReports } from "./views";

// Is file ki har query mein orgId token se aata hai: staff(req).orgId
const HOUR = 3_600_000;
const last30 = () => new Date(Date.now() - 30 * 24 * HOUR);

export const manageRouter = Router();
manageRouter.use(...requireRole("org_owner", "manager"));
manageRouter.use(teamRouter, assetsRouter, manageRequestsRouter);

const hoursTaken = (r: ReportDoc) => (r.resolvedAt!.getTime() - r.createdAt.getTime()) / HOUR;
const inTime = (r: ReportDoc) => r.resolvedAt! <= r.dueAt;
const average = (list: number[]) => (list.length ? Math.round((list.reduce((a, b) => a + b, 0) / list.length) * 10) / 10 : null);

manageRouter.get("/overview", async (req, res) => {
  const { org, orgId } = staff(req);
  const [open, fixed, pins, assets, team] = await Promise.all([
    Report.find({ orgId, isOpen: true }).sort({ dueAt: 1 }).limit(300),
    Report.find({ orgId, isOpen: false, resolvedAt: { $gt: last30() } }).sort({ resolvedAt: -1 }).limit(500),
    mapPins(org),
    Asset.countDocuments({ orgId }),
    Membership.countDocuments({ orgId, role: "technician", status: "active" }),
  ]);
  const body: Overview = {
    now: new Date().toISOString(),
    open: await staffReports(org, open),
    fixed: await staffReports(org, fixed.slice(0, 20)),
    pins,
    stats: {
      done: fixed.length,
      inTimePct: fixed.length ? Math.round((fixed.filter(inTime).length / fixed.length) * 100) : null,
      avgHours: average(fixed.map(hoursTaken)),
    },
    todo: { areas: org.areas.length, assets, team },
  };
  res.json(body);
});

manageRouter.get("/insights", async (req, res) => {
  const { org, orgId } = staff(req);
  const [done, all] = await Promise.all([
    Report.find({ orgId, isOpen: false, resolvedAt: { $gt: last30() } }).sort({ resolvedAt: -1 }).limit(500),
    Report.find({ orgId, createdAt: { $gt: last30() } }).select("problemTitle isSample").limit(5000),
  ]);
  const shown = await staffReports(org, done.slice(0, 10));
  const counts = new Map<string, number>();
  for (const r of all) counts.set(r.problemTitle, (counts.get(r.problemTitle) ?? 0) + 1);
  const body: Insights = {
    now: new Date().toISOString(), done: done.length, inTime: done.filter(inTime).length, avgHours: average(done.map(hoursTaken)),
    isSample: all.some((r) => r.isSample) || done.some((r) => r.isSample),
    repairs: shown
      .map((r, i) => ({ id: r.id, name: r.asset.name, title: r.problemTitle, hours: Math.round(hoursTaken(done[i]) * 10) / 10, targetHours: r.targetHours, late: !inTime(done[i]) }))
      .sort((a, b) => a.hours - b.hours),
    problems: [...counts].map(([title, count]) => ({ title, count })).sort((a, b) => b.count - a.count),
  };
  res.json(body);
});

manageRouter.get("/reports", async (req, res) => {
  const { org, orgId } = staff(req);
  const isOpen = req.query.open !== "false";
  const reports = await Report.find({ orgId, isOpen }).sort(isOpen ? { dueAt: 1 } : { resolvedAt: -1 }).limit(200);
  res.json({ now: new Date(), reports: await staffReports(org, reports) });
});

manageRouter.get("/reports/:id", async (req, res) => {
  const { org, orgId } = staff(req);
  const _id = objectId.parse(req.params.id);
  const report = await Report.findOne({ _id, orgId });
  if (!report) throw notFound("This report");
  const [events, followers] = await Promise.all([
    ReportEvent.find({ orgId, reportId: _id }).sort({ createdAt: 1 }),
    ReportFollower.find({ orgId, reportId: _id, $or: [{ note: { $ne: null } }, { where: { $ne: null } }] }).sort({ createdAt: 1 }).limit(50),
  ]);
  // "assigned" mein jis ko mila, baqi mein jis ne kiya
  const subject = events.map((e) => (e.type === "assigned" ? (e.data as { assigneeId?: typeof e.actorId }).assigneeId : e.actorId));
  const names = await memberNames(orgId, subject);
  const body: ReportDetail = {
    now: new Date().toISOString(),
    report: await staffReport(org, report),
    events: events.map((e, i) => ({ type: e.type, at: e.createdAt.toISOString(), who: names.get(String(subject[i])) ?? null })),
    notes: followers.map((f) => ({ note: f.note ?? null, where: f.where ?? null, at: f.createdAt.toISOString() })),
  };
  res.json(body);
});

manageRouter.post("/reports/:id/assign", async (req, res) => {
  const { assigneeId } = z.object({ assigneeId: objectId }).parse(req.body);
  const { org, orgId, membership } = staff(req);
  res.json({ report: await staffReport(org, await assignReport(orgId, objectId.parse(req.params.id), assigneeId, membership)) });
});

manageRouter.post("/reports/:id/part-sent", async (req, res) => {
  const { org, orgId, membership } = staff(req);
  res.json({ report: await staffReport(org, await partSent(orgId, objectId.parse(req.params.id), membership)) });
});

manageRouter.post("/photos", photoUpload, async (req, res) => {
  const { orgId, membership } = staff(req);
  res.status(201).json({ id: await savePhoto(req, orgId, "resolve", membership._id) });
});

manageRouter.post("/reports/:id/resolve", async (req, res) => {
  const { org, orgId, membership } = staff(req);
  res.json({ report: await staffReport(org, await resolveReport(orgId, objectId.parse(req.params.id), membership, resolveBody.parse(req.body))) });
});
