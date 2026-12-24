import type { Pin, StaffReport } from "@paani/shared";
import type { Types } from "mongoose";
import { Asset, Membership, Report, type AssetDoc, type OrgDoc, type ReportDoc } from "../models";
import { photoUrl } from "./photos";

type Id = Types.ObjectId;

export const areaName = (org: OrgDoc, key: string) => org.areas.find((a) => a.key === key)?.name ?? key;

// Membership -> naam. populate har jagah likhne ki jagah yahan.
export async function memberNames(orgId: Id, ids: (Id | null | undefined)[]) {
  const wanted = ids.filter((id): id is Id => !!id);
  if (wanted.length === 0) return new Map<string, string>();
  const people = await Membership.find({ orgId, _id: { $in: wanted } }).populate<{ userId: { fullName: string } }>("userId", "fullName");
  return new Map(people.map((p) => [p.id as string, p.userId?.fullName ?? "Former member"]));
}

export async function staffReports(org: OrgDoc, reports: ReportDoc[]): Promise<StaffReport[]> {
  const orgId = org._id;
  const [assets, names] = await Promise.all([
    Asset.find({ orgId, _id: { $in: reports.map((r) => r.assetId) } }),
    memberNames(orgId, reports.flatMap((r) => [r.assigneeId, r.help?.byId])),
  ]);
  const byId = new Map(assets.map((a) => [a.id as string, a]));
  return reports.map((r) => {
    const a = byId.get(String(r.assetId));
    return {
      id: r.id, assetId: String(r.assetId),
      asset: {
        code: a?.code ?? "", name: a?.name ?? "", areaName: areaName(org, r.areaKey), routeLabel: a?.routeLabel ?? null, driverLabel: a?.driverLabel ?? null,
        lat: a?.location?.coordinates[1] ?? null, lng: a?.location?.coordinates[0] ?? null,
      },
      kind: r.kind, areaKey: r.areaKey, problemKey: r.problemKey, problemTitle: r.problemTitle, targetHours: r.targetHours, closeWith: r.closeWith,
      status: r.status, isOpen: r.isOpen, needsManager: r.needsManager,
      help: r.help
        ? { reason: r.help.reason, note: r.help.note, at: r.help.at.toISOString(), by: names.get(String(r.help.byId)) ?? null, partSentAt: r.help.partSentAt?.toISOString() ?? null }
        : null,
      assigneeId: r.assigneeId ? String(r.assigneeId) : null, assigneeName: r.assigneeId ? (names.get(String(r.assigneeId)) ?? null) : null,
      affected: r.affectedCount, works: r.worksCount, reopenCount: r.reopenCount, isSample: r.isSample,
      createdAt: r.createdAt.toISOString(), assignedAt: r.assignedAt?.toISOString() ?? null, dueAt: r.dueAt.toISOString(), resolvedAt: r.resolvedAt?.toISOString() ?? null,
      photoUrl: photoUrl(r.photoId), resolvePhotoUrl: photoUrl(r.resolvePhotoId), answerText: r.answerText ?? null,
    };
  });
}
export const staffReport = async (org: OrgDoc, report: ReportDoc) => (await staffReports(org, [report]))[0];

// Laal: kisi ke paas nahi ya late. Peela: kaam jari. Warna chal raha hai.
export async function mapPins(org: OrgDoc): Promise<Pin[]> {
  const orgId = org._id;
  const [assets, open] = await Promise.all([
    Asset.find({ orgId, kind: "water_point", isActive: true, location: { $exists: true } }).sort({ code: 1 }).limit(1000),
    Report.find({ orgId, isOpen: true }).select("assetId status dueAt createdAt problemKey problemTitle photoId").sort({ dueAt: 1 }),
  ]);
  // Asli points aate hi farzi (sample) points map se hat jate hain: un ki jagah bhi farzi hai
  const real = assets.filter((a) => !a.isSample);
  const now = Date.now();
  const status = new Map<string, Pin["status"]>();
  const first = new Map<string, Pin["open"]>();
  for (const r of open) {
    const key = String(r.assetId);
    if (!first.has(key)) first.set(key, { problemKey: r.problemKey, title: r.problemTitle, createdAt: r.createdAt.toISOString(), dueAt: r.dueAt.toISOString(), photoUrl: photoUrl(r.photoId) });
    if (r.status === "new" || r.dueAt.getTime() < now) status.set(key, "broken");
    else if (status.get(key) !== "broken") status.set(key, "repair");
  }
  return (real.length ? real : assets).map((a: AssetDoc) => ({
    id: a.id, code: a.code, name: a.name, areaName: areaName(org, a.areaKey),
    lat: a.location!.coordinates[1], lng: a.location!.coordinates[0], status: status.get(a.id) ?? "running", isSample: a.isSample, open: first.get(a.id) ?? null,
  }));
}
