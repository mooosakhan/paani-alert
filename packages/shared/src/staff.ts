import type { Feature } from "./features";
import type { Kind, Problem } from "./problems";

// Login wale logon ke liye API ke jawab. Web aur app dono yehi types chalate hain.
export type StaffRole = "platform_owner" | "org_owner" | "manager" | "technician";
export type MemberStatus = "pending" | "active" | "declined" | "disabled";

export type Me = {
  user: { name: string; email: string };
  role: StaffRole;
  status: MemberStatus;
  areaKeys: string[];
  isAvailable: boolean;
  org: {
    slug: string; name: string; brandColor: string; kinds: Kind[]; domain: string | null; status: OrgStatus;
    features: Feature[]; areas: Area[];
  } | null;
};

export type OrgStatus = "setup" | "active" | "suspended";
export type Area = { key: string; name: string };

export const HELP_REASONS = ["part", "unavailable", "bigger"] as const;
export type HelpReason = (typeof HELP_REASONS)[number];
export type Help = { reason: HelpReason; note: string; at: string; by: string | null; partSentAt: string | null };

export type StaffReport = {
  id: string;
  assetId: string;
  asset: { code: string; name: string; areaName: string; routeLabel: string | null; driverLabel: string | null; lat: number | null; lng: number | null };
  kind: Kind; areaKey: string; problemKey: string; problemTitle: string; targetHours: number; closeWith: "photo" | "answer";
  status: "new" | "assigned" | "resolved"; isOpen: boolean;
  needsManager: boolean; // khud kisi ko nahi jayega, manager chunega
  help: Help | null;
  assigneeId: string | null; assigneeName: string | null;
  affected: number; works: number; reopenCount: number; isSample: boolean;
  createdAt: string; assignedAt: string | null; dueAt: string; resolvedAt: string | null;
  photoUrl: string | null; resolvePhotoUrl: string | null; answerText: string | null;
};
export type ReportEventView = { type: "created" | "assigned" | "resolved" | "reopened" | "help" | "part_sent"; at: string; who: string | null };
export type ReportDetail = {
  now: string; report: StaffReport; events: ReportEventView[]; notes: { note: string | null; where: string | null; at: string }[];
};

export type PinStatus = "running" | "repair" | "broken";
export type Pin = {
  id: string; code: string; name: string; areaName: string; lat: number; lng: number; status: PinStatus; isSample: boolean;
  open: { problemKey: string; title: string; createdAt: string; dueAt: string; photoUrl: string | null } | null; // sab se pehle khatam hone wali khuli report
};
export type Overview = {
  now: string; open: StaffReport[]; fixed: StaffReport[]; pins: Pin[];
  stats: { done: number; inTimePct: number | null; avgHours: number | null };
  todo: { areas: number; assets: number; team: number }; // nayi organization ki shuruaat
};

export type AssetRow = {
  id: string; code: string; name: string; kind: Kind; areaKey: string; lat: number | null; lng: number | null;
  routeLabel: string | null; driverLabel: string | null; isActive: boolean; isSample: boolean;
};

export type TeamMember = {
  id: string; name: string; email: string; role: Exclude<StaffRole, "platform_owner">; areaKeys: string[]; status: MemberStatus;
  isAvailable: boolean; openJobs: number; fixed30: number; isMe: boolean;
};
export type InviteRow = { id: string; email: string; role: "org_owner" | "manager" | "technician"; areaKeys: string[]; expiresAt: string };
export type TeamPage = { team: TeamMember[]; invites: InviteRow[] };

export type Insights = {
  now: string; done: number; inTime: number; avgHours: number | null; isSample: boolean;
  repairs: { id: string; name: string; title: string; hours: number; targetHours: number; late: boolean }[];
  problems: { title: string; count: number }[];
};

export type TechHome = { now: string; isAvailable: boolean; jobs: StaffReport[]; done: StaffReport[] };

export type OrgSettings = {
  slug: string; name: string; domain: string | null; brandColor: string; kinds: Kind[]; status: OrgStatus;
  allowedFeatures: Feature[]; features: Feature[]; areas: Area[]; problems: Problem[];
};
export type PlatformOrg = {
  id: string; slug: string; name: string; domain: string | null; brandColor: string; kinds: Kind[]; status: OrgStatus;
  featuresOn: number; featuresTotal: number; assets: number; open: number; late: number; hasOwner: boolean;
};

// Log is organization se kya maang sakte hain. Organization ki apni setting na ho to aam water plant.
// choices: "aap ko kya chahiye", taake visit se pehle manager ko andaza ho. Faisla poore ilaqe ka aik hi hota hai.
export type Offer = { name: string; short: string; choices: string[] };
const PLANT: Offer = { name: "water plant", short: "plant", choices: [] };
export const offerOf = (org: { offer?: Offer | null }): Offer => org.offer ?? PLANT;
// Jahan kai organizations aik sath dikhti hain: "Water plant", "Water facility", "Water tanker"
export const askTitle = (org: { kinds: readonly Kind[]; offer?: Offer | null }) => {
  const name = org.kinds.includes("water_point") ? offerOf(org).name : "water tanker";
  return name[0].toUpperCase() + name.slice(1);
};

export const PEOPLE_RANGES = ["Under 100", "100 to 500", "Over 500"] as const;
export type RequestStatus = "received" | "visit" | "approved" | "running" | "declined";
export const REQUEST_STEPS: RequestStatus[] = ["received", "visit", "approved", "running"];
export type RequestGroupView = {
  id: string; kind: Kind; areaKey: string; areaName: string; status: RequestStatus; reason: string | null; count: number; assetId: string | null; isSample: boolean;
  createdAt: string; requests: { landmark: string; need: string; people: string; source: string; phone: string | null; lat: number | null; lng: number | null; at: string }[];
};
export type RequestsPage = { offer: Offer; groups: RequestGroupView[] };
export type PublicRequest = {
  offer: Offer; need: string;
  now: string; orgSlug: string; orgName: string; brandColor: string; kind: Kind; areaName: string; landmark: string; people: string; count: number;
  status: RequestStatus; reason: string | null; steps: { status: RequestStatus; at: string }[]; pointCode: string | null;
};
export type PublicMap = { now: string; pins: Pin[] };

export const BRAND_COLORS = [["Blue", "#2459F2"], ["Plum", "#7A3E9D"], ["Slate", "#3A4A6B"], ["Brown", "#7B4B2A"], ["Leaf", "#3F7D20"]] as const;
export const TARGETS = [4, 24, 72, 168] as const;
export const MIN_PASSWORD = 10;
