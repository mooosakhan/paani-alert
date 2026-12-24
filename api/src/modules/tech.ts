import { HELP_REASONS } from "@paani/shared";
import { Router } from "express";
import { z } from "zod";
import { notFound } from "../lib/errors";
import { Membership, PushDevice, Report } from "../models";
import { requireRole, staff } from "./auth";
import { photoUpload, savePhoto } from "./photos";
import { objectId } from "./public";
import { askHelp, giveWaitingJobs, resolveReport } from "./report-service";
import { staffReport, staffReports } from "./views";

// Har query mein orgId aur membership token se: technician sirf apna kaam dekhta hai.

export const resolveBody = z.object({
  photoId: objectId.optional(),
  answerText: z.string().trim().min(1, "Write an answer first.").max(500, "Keep the answer under 500 characters.").optional(),
});

export const techRouter = Router();
techRouter.use(...requireRole("technician"));

techRouter.get("/jobs", async (req, res) => {
  const { org, orgId, membership } = staff(req);
  const mine = { orgId, assigneeId: membership._id };
  const [jobs, done] = await Promise.all([
    Report.find({ ...mine, isOpen: true }).sort({ dueAt: 1 }),
    Report.find({ ...mine, isOpen: false, resolvedAt: { $gt: new Date(Date.now() - 30 * 86_400_000) } }).sort({ resolvedAt: -1 }).limit(20),
  ]);
  res.json({ now: new Date(), isAvailable: membership.isAvailable, jobs: await staffReports(org, jobs), done: await staffReports(org, done) });
});

techRouter.get("/jobs/:id", async (req, res) => {
  const { org, orgId, membership } = staff(req);
  const job = await Report.findOne({ _id: objectId.parse(req.params.id), orgId, assigneeId: membership._id });
  if (!job) throw notFound("This job");
  res.json({ now: new Date(), job: await staffReport(org, job) });
});

techRouter.post("/photos", photoUpload, async (req, res) => {
  const { orgId, membership } = staff(req);
  res.status(201).json({ id: await savePhoto(req, orgId, "resolve", membership._id) });
});

techRouter.post("/jobs/:id/resolve", async (req, res) => {
  const { org, orgId, membership } = staff(req);
  res.json({ job: await staffReport(org, await resolveReport(orgId, objectId.parse(req.params.id), membership, resolveBody.parse(req.body))) });
});

techRouter.post("/jobs/:id/help", async (req, res) => {
  const { org, orgId, membership } = staff(req);
  const body = z
    .object({
      reason: z.enum(HELP_REASONS, "Choose what is stopping you."),
      note: z.string().trim().max(300, "Keep it under 300 characters.").default(""),
    })
    .refine((b) => b.reason === "unavailable" || b.note.length > 0, "Tell the manager what you need.")
    .parse(req.body);
  res.json({ job: await staffReport(org, await askHelp(orgId, objectId.parse(req.params.id), membership, body)) });
});

techRouter.patch("/availability", async (req, res) => {
  const { orgId, membership } = staff(req);
  const { isAvailable } = z.object({ isAvailable: z.boolean() }).parse(req.body);
  await Membership.updateOne({ _id: membership._id, orgId }, { isAvailable });
  if (isAvailable) await giveWaitingJobs(orgId, membership.areaKeys);
  res.json({ isAvailable });
});

const pushToken = z.object({ token: z.string().regex(/^Expo(nent)?PushToken\[[\w-]+\]$/) });
techRouter.post("/push-devices", async (req, res) => {
  const { token } = pushToken.parse(req.body);
  // Aik phone par doosra banda sign in kare to khabrein usi ko jayen
  await PushDevice.updateOne({ token }, { userId: staff(req).user._id }, { upsert: true });
  res.status(204).end();
});
techRouter.delete("/push-devices", async (req, res) => {
  await PushDevice.deleteOne({ token: pushToken.parse(req.body).token, userId: staff(req).user._id });
  res.status(204).end();
});
