// SAMPLE DATA. Yeh Saylani ka asli data nahi. Nakli reports sirf "Sample Point" aur sample truck par hain.
import { FEATURE_KEYS, FEATURES, PRESET_PROBLEMS, type Kind } from "@paani/shared";
import { randomToken } from "./lib/crypto";
import { Asset, Membership, Organization, Report, ReportEvent, ReportFollower, User, type OrgDoc, type Role } from "./models";
import { hashPassword } from "./modules/auth";

const HOUR = 3_600_000;

type Point = [code: string, name: string, area: string, lat: number, lng: number];
type Truck = [code: string, name: string, area: string, route: string, driver: string];
type Person = [email: string, name: string, role: Role, areas: string[]];
// fixedAfter null: abhi khuli hai
type Past = [code: string, problem: string, hoursAgo: number, fixedAfter: number | null, people: number];

type Sample = {
  name: string; slug: string; domains: string[]; kind: Kind; brandColor: string; areas: [string, string][];
  points?: Point[]; trucks?: Truck[]; people: Person[]; reports: Past[];
};

const SAYLANI: Sample = {
  name: "Saylani", slug: "saylani", domains: ["saylani.musakhan.tech"], kind: "water_point", brandColor: "#2459F2",
  areas: [
    ["korangi", "Korangi"], ["lyari", "Lyari"], ["orangi", "Orangi"], ["baldia", "Baldia"], ["landhi", "Landhi"],
    ["malir", "Malir"], ["nazimabad", "Nazimabad"], ["gulshan", "Gulshan-e-Iqbal"],
  ],
  // Coordinates ilaqe ke andazan hain
  points: [
    ["PA-001", "Sample Point Korangi 1", "korangi", 24.83, 67.13],
    ["PA-002", "Sample Point Korangi 2", "korangi", 24.839, 67.142],
    ["PA-003", "Sample Point Lyari 1", "lyari", 24.872, 66.995],
    ["PA-004", "Sample Point Lyari 2", "lyari", 24.865, 66.989],
    ["PA-005", "Sample Point Orangi", "orangi", 24.948, 66.99],
    ["PA-006", "Sample Point Baldia", "baldia", 24.915, 66.96],
    ["PA-007", "Sample Point Landhi", "landhi", 24.845, 67.19],
    ["PA-008", "Sample Point Malir", "malir", 24.893, 67.205],
    ["PA-009", "Sample Point Nazimabad", "nazimabad", 24.912, 67.031],
    ["PA-010", "Sample Point Gulshan", "gulshan", 24.92, 67.092],
  ],
  people: [
    ["owner@saylani.test", "Demo Owner", "org_owner", []],
    ["manager@saylani.test", "Demo Manager", "manager", []],
    ["tech1@saylani.test", "Demo Technician 1", "technician", ["korangi", "landhi"]],
    ["tech2@saylani.test", "Demo Technician 2", "technician", ["lyari", "baldia"]],
  ],
  reports: [
    ["PA-001", "filter", 480, 30, 6], ["PA-002", "filter", 432, 52, 3], ["PA-003", "leak", 384, 20, 4],
    ["PA-005", "filter", 360, 80, 9], ["PA-006", "power", 288, 12, 5], ["PA-007", "broken_tap", 264, 26, 2],
    ["PA-008", "dirty_water", 240, 44, 7], ["PA-009", "leak", 192, 96, 3], ["PA-010", "no_water", 168, 18, 8],
    ["PA-004", "filter", 120, 40, 4],
    ["PA-005", "no_water", 90, null, 11], ["PA-008", "leak", 5, null, 2], ["PA-003", "dirty_water", 6, null, 3],
  ],
};

const TANKERS: Sample = {
  name: "Sample Tankers", slug: "tankers", domains: [], kind: "truck", brandColor: "#7A3E9D",
  areas: [["korangi", "Korangi"], ["landhi", "Landhi"], ["malir", "Malir"]],
  trucks: [
    ["KHI-014", "Truck KHI-014", "korangi", "Korangi route", "Driver 2"],
    ["KHI-022", "Truck KHI-022", "landhi", "Landhi route", "Driver 5"],
    ["KHI-031", "Truck KHI-031", "malir", "Malir route", "Driver 7"],
  ],
  people: [
    ["owner@tankers.test", "Demo Tanker Owner", "org_owner", []],
    ["manager@tankers.test", "Demo Tanker Manager", "manager", []],
    ["dispatcher1@tankers.test", "Dispatcher 1", "technician", ["korangi", "landhi"]],
  ],
  reports: [["KHI-014", "truck_late", 200, 3, 4], ["KHI-031", "truck_no_show", 1, null, 2]],
};

async function addSample(s: Sample, passwordHash: string, local: boolean): Promise<OrgDoc> {
  const features = FEATURE_KEYS.filter((f) => (FEATURES[f] as readonly string[]).includes(s.kind));
  const problems = PRESET_PROBLEMS[s.kind];
  const org = await Organization.create({
    name: s.name, slug: s.slug, status: "active", domains: local ? [...s.domains, `${s.slug}.localhost`] : s.domains, kinds: [s.kind], brandColor: s.brandColor,
    allowedFeatures: features, features, areas: s.areas.map(([key, name]) => ({ key, name })), problems,
  });
  const orgId = org._id;

  const assets = await Asset.create([
    ...(s.points ?? []).map(([code, name, areaKey, lat, lng]) => ({
      orgId, kind: s.kind, code, name, areaKey, isSample: true, location: { type: "Point" as const, coordinates: [lng, lat] },
    })),
    ...(s.trucks ?? []).map(([code, name, areaKey, routeLabel, driverLabel]) => ({
      orgId, kind: s.kind, code, name, areaKey, routeLabel, driverLabel, isSample: true,
    })),
  ]);

  const users = await User.create(s.people.map(([email, fullName]) => ({ email, fullName, passwordHash })));
  await Membership.create(s.people.map(([, , role, areaKeys], i) => ({ orgId, userId: users[i]._id, role, areaKeys, status: "active" as const })));

  const now = Date.now();
  for (const [code, problemKey, hoursAgo, fixedAfter, people] of s.reports) {
    const asset = assets.find((a) => a.code === code)!;
    const problem = problems.find((p) => p.key === problemKey)!;
    const createdAt = new Date(now - hoursAgo * HOUR);
    const resolvedAt = fixedAfter === null ? null : new Date(createdAt.getTime() + fixedAfter * HOUR);
    const report = await Report.create({
      orgId, assetId: asset._id, kind: s.kind, areaKey: asset.areaKey,
      problemKey, problemTitle: problem.title, targetHours: problem.targetHours, closeWith: problem.closeWith, isUnsafe: problem.isUnsafe,
      status: resolvedAt ? "resolved" : "new", isOpen: !resolvedAt, resolvedAt,
      dueAt: new Date(createdAt.getTime() + problem.targetHours * HOUR),
      affectedCount: people, trackingToken: randomToken(), isSample: true, createdAt,
    });
    // Ginti followers se nikalti hai, is liye namoone ke log bhi rows hain
    await ReportFollower.insertMany(
      Array.from({ length: people }, (_, i) => ({ orgId, reportId: report._id, deviceId: `sample-${i}`, isAffected: true })),
    );
    await ReportEvent.create({ orgId, reportId: report._id, type: "created", createdAt });
    if (resolvedAt) await ReportEvent.create({ orgId, reportId: report._id, type: "resolved", createdAt: resolvedAt });
  }
  return org;
}

// local: computer par saylani.localhost:3000 bhi chale, asli domain ki tarah
export async function addSampleData(password: string, { local = false } = {}) {
  const hash = await hashPassword(password);
  return { saylani: await addSample(SAYLANI, hash, local), tankers: await addSample(TANKERS, hash, local) };
}

export const SAMPLE_EMAILS = [...SAYLANI.people, ...TANKERS.people].map(([email]) => email);
export const SAMPLE_SLUGS = [SAYLANI.slug, TANKERS.slug];
export const hasSampleData = async () =>
  !!(await Organization.exists({ slug: { $in: SAMPLE_SLUGS } })) || !!(await User.exists({ email: { $in: SAMPLE_EMAILS } }));
