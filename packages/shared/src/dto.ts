import type { Feature } from "./features";
import type { Kind } from "./problems";
import type { Offer } from "./staff";

// API jo aam logon ko bhejti hai. Technician ka naam, note ya phone in mein kabhi nahi.
export type PublicOrg = { slug: string; name: string; brandColor: string; kinds: Kind[]; acceptsReports: boolean; features: Feature[]; areas: { key: string; name: string }[]; offer: Offer };

export type PublicAsset = {
  code: string;
  name: string;
  kind: Kind;
  areaName: string;
  routeLabel: string | null;
  driverLabel: string | null;
  isSample: boolean;
};

export type ProblemChoice = { key: string; label: string; title: string; targetHours: number };

export type AssetPage = {
  now: string;
  asset: PublicAsset;
  problems: ProblemChoice[];
  lastRepairHours: number | null;
  // Khuli reports, sab se zyada mutasir log pehle
  openReports: { id: string; title: string; affected: number; targetHours: number; createdAt: string; dueAt: string; assigned: boolean; photoUrl: string | null }[];
  // "Do not drink" sirf jab ganda pani ki report khuli ho
  unsafe: { title: string; token: string; nearest: { code: string; name: string; lat: number; lng: number } | null } | null;
};

export type Track = {
  now: string; // server ka waqt, taake phone ki ghari ghalat ho to bhi countdown sahi rahe
  org: PublicOrg;
  asset: PublicAsset;
  status: "new" | "assigned" | "resolved";
  problemKey: string;
  problemTitle: string;
  targetHours: number;
  closeWith: "photo" | "answer";
  affected: number;
  reopenCount: number;
  createdAt: string;
  assignedAt: string | null;
  resolvedAt: string | null;
  dueAt: string;
  photoUrl: string | null;
  resolvePhotoUrl: string | null;
  answerText: string | null;
  unsafe: boolean; // khuli hai aur pani peene ke laiq nahi
};

export const STILL_BROKEN_REASONS = ["same", "came_back", "other"] as const;
export type StillBrokenReason = (typeof STILL_BROKEN_REASONS)[number];

export type SentReport = { token: string; merged: boolean };
