// SAMPLE DATA. Yeh Saylani ka asli data nahi. Naam aur waqt asli jaise hain, magar points, log aur reports sab farzi hain.
// Is liye har point, truck aur report par isSample: true hai, aur screen par "Sample data" likha aata hai. Saylani ke asli plants yahan nahi: npm run import-plants.
import { FEATURE_KEYS, FEATURES, PRESET_PROBLEMS, type Kind, type Offer, type PEOPLE_RANGES } from "@paani/shared";
import { randomToken } from "./lib/crypto";
import { putPhoto } from "./lib/storage";
import { Asset, Membership, Organization, Photo, Report, ReportEvent, ReportFollower, RequestGroup, User, WaterRequest, type OrgDoc, type Role } from "./models";
import { hashPassword } from "./modules/auth";

const HOUR = 3_600_000;

type Point = [code: string, name: string, area: string, lat: number, lng: number];
type Truck = [code: string, name: string, area: string, route: string, driver: string];
type Person = [email: string, name: string, role: Role, areas: string[]];
// fixedAfter null: abhi khuli hai
type Past = [code: string, problem: string, hoursAgo: number, fixedAfter: number | null, people: number, notes?: string[]];
type Ask = [area: string, landmark: string, people: (typeof PEOPLE_RANGES)[number], source: string, hoursAgo: number, need?: string];

type Sample = {
  name: string; slug: string; domains: string[]; kind: Kind; brandColor: string; areas: [string, string][]; offer?: Offer;
  points?: Point[]; trucks?: Truck[]; people: Person[]; reports: Past[]; asks: Ask[];
};

const SAYLANI: Sample = {
  name: "Saylani", slug: "saylani", domains: ["saylani.musakhan.tech"], kind: "water_point", brandColor: "#2459F2",
  areas: [
    ["korangi", "Korangi"], ["lyari", "Lyari"], ["orangi", "Orangi"], ["baldia", "Baldia"], ["landhi", "Landhi"],
    ["malir", "Malir"], ["nazimabad", "Nazimabad"], ["gulshan", "Gulshan-e-Iqbal"],
  ],
  // Coordinates ilaqe ke andazan hain
  points: [
    ["PA-001", "Sector 33 Market, Korangi", "korangi", 24.8302, 67.1304],
    ["PA-002", "Sector 48 Bus Stop, Korangi", "korangi", 24.8391, 67.1418],
    ["PA-003", "Corner Street, Lyari", "lyari", 24.8717, 66.9952],
    ["PA-004", "Football Ground Gate, Lyari", "lyari", 24.8653, 66.9894],
    ["PA-005", "Main Bazaar, Orangi", "orangi", 24.9478, 66.9903],
    ["PA-006", "School Road, Baldia", "baldia", 24.9152, 66.9597],
    ["PA-007", "Vegetable Market, Landhi", "landhi", 24.8449, 67.1902],
    ["PA-008", "Clinic Road, Malir", "malir", 24.8931, 67.2047],
    ["PA-009", "Park Gate, Nazimabad", "nazimabad", 24.9118, 67.0312],
    ["PA-010", "Block 10 Market, Gulshan", "gulshan", 24.9204, 67.0917],
  ],
  people: [
    ["owner@saylani.test", "Kashif Memon", "org_owner", []],
    ["manager@saylani.test", "Sana Qureshi", "manager", []],
    ["tech1@saylani.test", "Imran Ansari", "technician", ["korangi", "landhi"]],
    ["tech2@saylani.test", "Bilal Baloch", "technician", ["lyari", "baldia"]],
  ],
  reports: [
    ["PA-006", "leak", 681.4, 27.3, 3], ["PA-010", "filter", 655.2, 49.6, 8], ["PA-001", "broken_tap", 628.7, 21.8, 5],
    ["PA-003", "power", 596.1, 9.4, 12], ["PA-008", "filter", 561.9, 68.2, 6], ["PA-004", "leak", 533.3, 31.5, 2],
    ["PA-001", "filter", 482.6, 30.7, 6, ["Paani ka zaiqa badal gaya hai"]], ["PA-007", "no_water", 455.8, 15.2, 17],
    ["PA-002", "filter", 431.5, 52.3, 3], ["PA-003", "leak", 386.2, 19.6, 4], ["PA-005", "filter", 357.4, 81.7, 9],
    ["PA-009", "broken_tap", 322.9, 44.1, 3], ["PA-006", "power", 290.3, 11.9, 5], ["PA-007", "broken_tap", 262.7, 26.4, 2],
    ["PA-008", "dirty_water", 241.1, 43.8, 7, ["Paani peela aa raha hai"]], ["PA-002", "no_water", 214.6, 13.7, 14],
    ["PA-009", "leak", 191.8, 95.2, 3], ["PA-010", "no_water", 166.9, 18.3, 8], ["PA-001", "leak", 143.5, 24.9, 4],
    ["PA-004", "filter", 121.3, 39.6, 4], ["PA-010", "leak", 98.2, 28.8, 2],
    ["PA-005", "no_water", 90.4, null, 11, ["Subah se line lagi hai, paani nahi aa raha", "No water for the third day"]],
    ["PA-008", "leak", 5.3, null, 2], ["PA-003", "dirty_water", 6.2, null, 3, ["Paani mein badbu hai"]],
    ["PA-002", "leak", 20.6, null, 4, ["Tap does not close fully"]],
  ],
  asks: [
    ["orangi", "Near the main chowk, Orangi", "100 to 500", "Tanker, twice a week", 70],
    ["orangi", "Behind the girls school", "Under 100", "Shop water", 40],
    ["orangi", "Cloth market gate", "Over 500", "Boring water, not clean", 12],
    ["malir", "Bus stop on the main road, Malir", "Under 100", "Neighbour's tap", 30],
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
    ["owner@tankers.test", "Rashid Khan", "org_owner", []],
    ["manager@tankers.test", "Nadia Shaikh", "manager", []],
    ["dispatcher1@tankers.test", "Waqas Ali", "technician", ["korangi", "landhi"]],
  ],
  reports: [["KHI-014", "truck_late", 200, 3, 4], ["KHI-031", "truck_no_show", 1, null, 2]],
  asks: [["malir", "Colony gate 2, Malir", "Under 100", "No water since Monday", 5]],
};

// Tayaba Organisation (tayaba.org) ka test. Un ki ijazat abhi nahi li, is liye naam ke sath "demo" aur nakli kaam sirf Sample Point par.
// Areas woh zile hain jahan un ki apni report ya website kaam batati hai: data/tayaba-areas.csv. Un ki facilities: npm run import-plants -- tayaba
const TAYABA: Sample = {
  name: "Tayaba (demo)", slug: "tayaba", domains: [], kind: "water_point", brandColor: "#3F7D20",
  offer: { name: "water facility", short: "facility", choices: ["Solar water point", "H2O Wheels", "Not sure"] },
  areas: [
    ["bahawalnagar", "Bahawalnagar"], ["bahawalpur", "Bahawalpur"], ["dadu", "Dadu"], ["ghotki", "Ghotki"], ["jacobabad", "Jacobabad"],
    ["jaffarabad", "Jaffarabad"], ["jhal-magsi", "Jhal Magsi"], ["lasbela", "Lasbela"], ["layyah", "Layyah"], ["mirpur-khas", "Mirpur Khas"],
    ["naseerabad", "Naseerabad"], ["noshki", "Noshki"], ["rahim-yar-khan", "Rahim Yar Khan"], ["rajanpur", "Rajanpur"], ["sanghar", "Sanghar"],
    ["sheikhupura", "Sheikhupura"], ["sohbatpur", "Sohbatpur"], ["swat", "Swat"], ["tharparkar", "Tharparkar"], ["thatta", "Thatta"],
    ["umerkot", "Umerkot"],
    ["other", "Another district"],
  ],
  points: [["TW-001", "Sample Point", "tharparkar", 24.7436, 69.8061]],
  people: [
    ["owner@tayaba.test", "Demo Owner", "org_owner", []],
    ["manager@tayaba.test", "Demo Manager", "manager", []],
    ["tech1@tayaba.test", "Demo Technician", "technician", ["tharparkar", "umerkot"]],
  ],
  reports: [["TW-001", "power", 310, 41, 6], ["TW-001", "leak", 120, 22, 3], ["TW-001", "no_water", 9, null, 4]],
  asks: [
    ["tharparkar", "Sample village, near the school", "100 to 500", "A well, two hours on foot", 52, "Solar water point"],
    ["tharparkar", "Sample village, by the mosque", "Under 100", "The same well", 20, "H2O Wheels"],
    ["rajanpur", "Sample village, main road", "Over 500", "Hand pump, salty water", 31, "Solar water point"],
  ],
};

// Raat 11 se subah 7 (Karachi) wala waqt 8 ghante aage: raat ko na koi report bhejta hai na theek karta hai
const daytime = (d: Date) => {
  const hour = (d.getUTCHours() + 5) % 24;
  return hour >= 23 || hour < 7 ? new Date(d.getTime() + 8 * HOUR) : d;
};

type Pictures = { before: Buffer; after: Buffer };

async function addSample(s: Sample, passwordHash: string, local: boolean, pictures?: Pictures): Promise<OrgDoc> {
  const features = FEATURE_KEYS.filter((f) => (FEATURES[f] as readonly string[]).includes(s.kind));
  const problems = PRESET_PROBLEMS[s.kind];
  const org = await Organization.create({
    name: s.name, slug: s.slug, status: "active", domains: local ? [...s.domains, `${s.slug}.localhost`] : s.domains, kinds: [s.kind], brandColor: s.brandColor,
    allowedFeatures: features, features, offer: s.offer ?? null, areas: s.areas.map(([key, name]) => ({ key, name })), problems,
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
  const members = await Membership.create(s.people.map(([, , role, areaKeys], i) => ({ orgId, userId: users[i]._id, role, areaKeys, status: "active" as const })));

  // Jis area mein technician hai us ki report usi ke paas. Purani fixed reports kisi na kisi ne to theek ki hain.
  const techs = members.filter((m) => m.role === "technician");
  const addPhoto = async (bytes: Buffer | undefined, purpose: "report" | "resolve") =>
    bytes ? (await Photo.create({ orgId, storageKey: await putPhoto(bytes), purpose, state: "attached" }))._id : null;

  const now = Date.now();
  for (const [code, problemKey, hoursAgo, fixedAfter, people, notes = []] of s.reports) {
    const asset = assets.find((a) => a.code === code)!;
    const problem = problems.find((p) => p.key === problemKey)!;
    const sentAt = new Date(now - hoursAgo * HOUR);
    const createdAt = fixedAfter === null ? sentAt : daytime(sentAt);
    const resolvedAt = fixedAfter === null ? null : daytime(new Date(createdAt.getTime() + fixedAfter * HOUR));
    const covers = techs.find((t) => t.areaKeys.includes(asset.areaKey));
    const assignee = covers ?? (resolvedAt ? techs[0] : undefined);
    const nal = s.kind === "water_point" ? pictures : undefined;
    const report = await Report.create({
      orgId, assetId: asset._id, kind: s.kind, areaKey: asset.areaKey,
      problemKey, problemTitle: problem.title, targetHours: problem.targetHours, closeWith: problem.closeWith, isUnsafe: problem.isUnsafe,
      status: resolvedAt ? "resolved" : assignee ? "assigned" : "new", isOpen: !resolvedAt, resolvedAt,
      assigneeId: assignee?._id ?? null, assignedAt: assignee ? createdAt : null,
      photoId: await addPhoto(nal?.before, "report"), resolvePhotoId: resolvedAt ? await addPhoto(nal?.after, "resolve") : null,
      dueAt: new Date(createdAt.getTime() + problem.targetHours * HOUR),
      affectedCount: people, trackingToken: randomToken(), isSample: true, createdAt,
    });
    // Ginti followers se nikalti hai, is liye namoone ke log bhi rows hain
    await ReportFollower.insertMany(
      Array.from({ length: people }, (_, i) => ({ orgId, reportId: report._id, deviceId: `sample-${i}`, isAffected: true, note: notes[i] ?? null, createdAt })),
    );
    await ReportEvent.create({ orgId, reportId: report._id, type: "created", createdAt });
    if (assignee) await ReportEvent.create({ orgId, reportId: report._id, type: "assigned", data: { assigneeId: assignee._id }, createdAt });
    if (resolvedAt) await ReportEvent.create({ orgId, reportId: report._id, type: "resolved", actorId: assignee?._id, createdAt: resolvedAt });
  }

  for (const [areaKey, landmark, people, source, hoursAgo, need = ""] of s.asks) {
    const at = new Date(now - hoursAgo * HOUR);
    const group =
      (await RequestGroup.findOneAndUpdate({ orgId, kind: s.kind, areaKey, isOpen: true }, { $inc: { count: 1 } }, { returnDocument: "after" })) ??
      (await RequestGroup.create({ orgId, kind: s.kind, areaKey, count: 1, steps: [{ status: "received", at }], createdAt: at }));
    await WaterRequest.create({ orgId, groupId: group._id, deviceId: `sample-${hoursAgo}`, trackingToken: randomToken(), landmark, need, people, source, createdAt: at });
  }
  return org;
}

const SAMPLE_ADMIN = "admin@paani.test";

// local: computer par saylani.localhost:3000 bhi chale, asli domain ki tarah
export async function addSampleData(password: string, { local = false, pictures }: { local?: boolean; pictures?: Pictures } = {}) {
  const hash = await hashPassword(password);
  // Super admin namoona sirf computer par. Live par: npm run create-owner
  if (local) await User.create({ email: SAMPLE_ADMIN, fullName: "Demo Super Admin", passwordHash: hash, isPlatformOwner: true });
  return {
    saylani: await addSample(SAYLANI, hash, local, pictures), tankers: await addSample(TANKERS, hash, local, pictures), tayaba: await addSample(TAYABA, hash, local, pictures),
  };
}
// Jis database mein baqi sample pehle se ho us mein sirf Tayaba
export async function addTayaba(password: string, { local = false, pictures }: { local?: boolean; pictures?: Pictures } = {}) {
  return addSample(TAYABA, await hashPassword(password), local, pictures);
}
export const hasTayaba = async () => !!(await Organization.exists({ slug: TAYABA.slug })) || !!(await User.exists({ email: { $in: TAYABA.people.map(([email]) => email) } }));

export const SAMPLE_EMAILS = [...SAYLANI.people, ...TANKERS.people, ...TAYABA.people].map(([email]) => email);
export const SAMPLE_SLUGS = [SAYLANI.slug, TANKERS.slug, TAYABA.slug];
export const hasSampleData = async () =>
  !!(await Organization.exists({ slug: { $in: SAMPLE_SLUGS } })) || !!(await User.exists({ email: { $in: SAMPLE_EMAILS } }));
