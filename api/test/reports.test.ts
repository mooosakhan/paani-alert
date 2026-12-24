import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Asset, Membership, Organization, Photo, Report, ReportEvent, ReportFollower, type OrgDoc } from "../src/models";
import { removeAbandonedPhotos } from "../src/modules/photos";
import { nearestSafeAsset } from "../src/modules/report-service";
import { api, app, device, jpeg, send, signIn, startDb, stopDb, track, uploadPhoto } from "./setup";

let saylani: OrgDoc;
let tankers: OrgDoc;
beforeAll(async () => void ({ saylani, tankers } = await startDb()));
afterAll(stopDb);

const HOUR = 3_600_000;
const byToken = async (org: OrgDoc, trackingToken: string) => (await Report.findOne({ orgId: org._id, trackingToken }))!;
const scan = (slug: string, code: string) => request(app).get(`${api}/public/orgs/${slug}/assets/${code}`);
const fix = async (org: OrgDoc, token: string, email = "manager@saylani.test") => {
  const manager = await signIn(email);
  const photoId = (await manager.upload("/manage/photos")).body.id;
  return manager.post(`/manage/reports/${(await byToken(org, token)).id}/resolve`, { photoId });
};

describe("report bhejna", () => {
  it("photo, khud technician, aur masle ka apna target", async () => {
    const photoId = await uploadPhoto("saylani");
    const res = await send("saylani", { code: "pa-001", problemKey: "leak", photoId, note: "since morning" });
    expect([res.status, res.body.merged]).toEqual([201, false]);
    const t = await track(res.body.token);
    expect(t).toMatchObject({ status: "assigned", problemTitle: "Leaking tap", targetHours: 72, affected: 1, asset: { code: "PA-001", areaName: "Korangi" } });
    expect(Date.parse(t.dueAt) - Date.parse(t.createdAt)).toBeLessThanOrEqual(72 * HOUR);
    // Aam banda technician ka naam ya kisi ka note na dekhe
    expect(JSON.stringify(t)).not.toMatch(/Technician|since morning|assignee|deviceId/);

    const photo = await request(app).get(t.photoUrl);
    expect([photo.status, photo.headers["content-type"]]).toEqual([200, "image/jpeg"]);
    expect(photo.body.includes("GPS")).toBe(false); // jagah hat chuki
    expect((await request(app).get(t.photoUrl.replace(/s=.{4}/, "s=AAAA"))).status).toBe(403);
  });

  it("20 log aik sath: aik hi report, ginti 20", async () => {
    const all = await Promise.all(Array.from({ length: 20 }, () => send("saylani", { code: "PA-002", problemKey: "broken_tap" })));
    expect(all.every((r) => r.status < 300)).toBe(true);
    expect(new Set(all.map((r) => r.body.token)).size).toBe(1);
    expect(all.filter((r) => !r.body.merged)).toHaveLength(1);
    expect((await track(all[0].body.token)).affected).toBe(20);
  });

  it("wahi phone dobara bheje to ginti nahi barhti, aur photo zaya nahi hoti", async () => {
    const deviceId = device();
    const photoId = await uploadPhoto("saylani");
    const body = { code: "PA-009", problemKey: "leak", deviceId, photoId };
    const [a, b] = await Promise.all([send("saylani", body), send("saylani", body)]);
    const c = await send("saylani", body);
    expect([a.body.token, b.status < 300, c.status]).toEqual([b.body.token, true, 200]);
    expect(await track(a.body.token)).toMatchObject({ affected: 1, photoUrl: expect.stringContaining(photoId) });
  });

  it("mera bhi yahi masla hai", async () => {
    const page = (await scan("saylani", "PA-008")).body;
    expect(page.openReports[0]).toMatchObject({ title: "Leaking tap", affected: 2 });
    const url = `${api}/public/orgs/saylani/reports/${page.openReports[0].id}/me-too`;
    const deviceId = device();
    const first = await request(app).post(url).send({ deviceId });
    await request(app).post(url).send({ deviceId });
    expect((await track(first.body.token)).affected).toBe(3);
  });

  it("ghalat cheez rukti hai", async () => {
    const theirs = await uploadPhoto("tankers");
    const codes = await Promise.all([
      send("saylani", { code: "PA-001", problemKey: "truck_no_show" }),
      send("saylani", { code: "PA-001", problemKey: "leak", deviceId: "x" }),
      send("saylani", { code: "PA-001", problemKey: "leak", note: "n".repeat(501) }),
      send("saylani", { code: "PA-999", problemKey: "leak" }),
      send("saylani", { code: "KHI-014", problemKey: "leak" }),
      send("nahi-hai", { code: "PA-001", problemKey: "leak" }),
      send("saylani", { code: "PA-010", problemKey: "leak", photoId: theirs }), // doosri organization ki photo
      send("saylani", { code: { $ne: null }, problemKey: "leak" }),
      request(app).post(`${api}/public/orgs/saylani/photos`).attach("photo", Buffer.from("<svg>"), "a.jpg"),
      request(app).post(`${api}/public/orgs/saylani/photos`).attach("photo", Buffer.concat([jpeg(), Buffer.alloc(5_000_000)]), "a.jpg"),
      request(app).get(`${api}/public/track/${"a".repeat(22)}`),
    ]);
    expect(codes.map((r) => r.status)).toEqual([400, 400, 400, 404, 404, 404, 400, 400, 415, 413, 404]);
    expect(codes.every((r) => r.body.error.message)).toBe(true);
  });

  it("ruki hui organization nayi report nahi leti, purana link chalta hai", async () => {
    const { token } = (await send("tankers", { code: "KHI-022", problemKey: "truck_late" })).body;
    await Organization.updateOne({ _id: tankers._id }, { status: "suspended" });
    expect((await send("tankers", { code: "KHI-022", problemKey: "truck_leak" })).status).toBe(403);
    expect((await track(token)).status).toBe("assigned");
    await Organization.updateOne({ _id: tankers._id }, { status: "active" });
  });
});

describe("address se organization", () => {
  it("apne domain se wahi organization, anjaan domain par 404", async () => {
    const codes = await Promise.all(["saylani.musakhan.tech", "nahi.musakhan.tech", "saylani.", "a..b", "SAYLANI"].map((h) => request(app).get(`${api}/public/orgs/${h}`)));
    expect(codes.map((r) => [r.status, r.body.slug])).toEqual([[200, "saylani"], [404, undefined], [404, undefined], [404, undefined], [404, undefined]]);
    expect((await scan("saylani.musakhan.tech", "PA-001")).body.asset.code).toBe("PA-001");
    expect((await scan("saylani.musakhan.tech", "KHI-014")).status).toBe(404);
  });

  it("ek domain do organizations ko nahi mil sakta", async () => {
    await expect(Organization.updateOne({ slug: "tankers" }, { domains: ["Saylani.musakhan.tech"] })).rejects.toMatchObject({ code: 11000 });
  });
});

describe("har organization ki apni settings", () => {
  it("truck: jawab 4 ghante mein, aur paise wali shikayat sirf manager ko", async () => {
    const late = await track((await send("tankers", { code: "KHI-014", problemKey: "truck_no_show", where: "street 4" })).body.token);
    expect(late).toMatchObject({ targetHours: 4, closeWith: "answer", status: "assigned", asset: { routeLabel: "Korangi route" } });
    const money = await track((await send("tankers", { code: "KHI-014", problemKey: "truck_money" })).body.token);
    expect(money.status).toBe("new");
  });

  it("ganda pani: warning aur qareebi saaf point, feature off ho to ghaib", async () => {
    const page = (await scan("saylani", "PA-003")).body;
    expect(page.unsafe).toMatchObject({ title: "Dirty water", nearest: { code: "PA-004" } });
    await Organization.updateOne({ _id: saylani._id }, { $pull: { features: "unsafeWarning" } });
    expect((await scan("saylani", "PA-003")).body.unsafe).toBeNull();
    await Organization.updateOne({ _id: saylani._id }, { $push: { features: "unsafeWarning" } });
  });

  it("settings badalne se purani report ka waada nahi badalta, band masla nahi chalta", async () => {
    const { token } = (await send("saylani", { code: "PA-010", problemKey: "filter" })).body;
    await Organization.updateOne({ _id: saylani._id, "problems.key": "filter" }, { "problems.$.targetHours": 5, "problems.$.isOn": false });
    expect((await track(token)).targetHours).toBe(72);
    expect((await send("saylani", { code: "PA-009", problemKey: "filter" })).status).toBe(400);
    expect((await scan("saylani", "PA-009")).body.problems.map((p: { key: string }) => p.key)).not.toContain("filter");
  });

  it("jis ke paas kam kaam ho report usay jati hai", async () => {
    const [one] = await Membership.find({ orgId: saylani._id, role: "technician" }).sort({ _id: 1 });
    await Membership.updateMany({ orgId: saylani._id, role: "technician" }, { areaKeys: ["gulshan", "korangi", "landhi", "lyari", "baldia"] });
    const report = await byToken(saylani, (await send("saylani", { code: "PA-010", problemKey: "power" })).body.token);
    expect(String(report.assigneeId)).not.toBe(one.id); // pehle wale ke paas PA-001 aur PA-002 hain
    await Membership.updateMany({ orgId: saylani._id, role: "technician" }, { isAvailable: false });
    expect((await track((await send("saylani", { code: "PA-010", problemKey: "leak" })).body.token)).status).toBe("new");
    await Membership.updateMany({ orgId: saylani._id, role: "technician" }, { isAvailable: true });
  });
});

describe("theek hona aur dobara khulna", () => {
  it("photo ke baghair band nahi hoti, technician sirf apna kaam band karta hai", async () => {
    const { token } = (await send("saylani", { code: "PA-006", problemKey: "leak" })).body;
    const report = await byToken(saylani, token);
    const [t1, t2] = await Promise.all([signIn("tech1@saylani.test"), signIn("tech2@saylani.test")]);
    const people = await Membership.find({ orgId: saylani._id, role: "technician" }).sort({ _id: 1 });
    const [mine, other] = String(report.assigneeId) === people[0].id ? [t1, t2] : [t2, t1];

    const photoId = (await mine.upload("/tech/photos")).body.id;
    expect((await other.post(`/tech/jobs/${report.id}/resolve`, { photoId })).status).toBe(404);
    expect((await mine.post(`/tech/jobs/${report.id}/resolve`)).body.error.code).toBe("photo_needed");
    expect((await mine.post(`/tech/jobs/${report.id}/resolve`, { photoId })).status).toBe(200);
    expect((await mine.post(`/tech/jobs/${report.id}/resolve`, { photoId })).status).toBe(200); // wahi button dobara
    expect(await track(token)).toMatchObject({ status: "resolved", resolvePhotoUrl: expect.stringContaining(photoId) });
  });

  it("truck par likha hua jawab lazmi", async () => {
    const { token } = (await send("tankers", { code: "KHI-031", problemKey: "truck_leak" })).body;
    const manager = await signIn("manager@tankers.test");
    const url = `/manage/reports/${(await byToken(tankers, token)).id}/resolve`;
    expect((await manager.post(url)).body.error.code).toBe("answer_needed");
    expect((await manager.post(url, { answerText: "New truck at 6 pm." })).status).toBe(200);
    expect((await track(token)).answerText).toBe("New truck at 6 pm.");
  });

  it("yes, it works: aik phone aik dafa, aur khuli report par nahi", async () => {
    const { token } = (await send("saylani", { code: "PA-007", problemKey: "leak" })).body;
    const works = (deviceId: string) => request(app).post(`${api}/public/track/${token}/works`).send({ deviceId });
    const phone = device();
    expect((await works(phone)).status).toBe(409);
    await fix(saylani, token);
    expect((await works(phone)).status).toBe(204);
    await works(phone);
    await works(device());
    expect((await byToken(saylani, token)).worksCount).toBe(2);
  });

  it("still broken: wahi report, pehli deadline, manager ke paas", async () => {
    const { token } = (await send("saylani", { code: "PA-004", problemKey: "leak" })).body;
    const before = await track(token);
    await fix(saylani, token);
    const again = () => request(app).post(`${api}/public/track/${token}/still-broken`).send({ deviceId: device(), reason: "came_back" });
    const answers = await Promise.all([again(), again()]); // do log aik sath
    expect(answers.map((a) => [a.status, a.body.token])).toEqual([[200, token], [200, token]]);
    expect(await track(token)).toMatchObject({ status: "new", dueAt: before.dueAt, reopenCount: 1, resolvePhotoUrl: null, resolvedAt: null, affected: 3 });
    const report = await byToken(saylani, token);
    const events = await ReportEvent.find({ orgId: saylani._id, reportId: report._id }).sort({ createdAt: 1 });
    expect(events.map((e) => e.type)).toEqual(["created", "assigned", "resolved", "reopened"]);
    expect(events[3].data.resolvePhotoId).toBeTruthy(); // purani repair ka saboot mehfooz
  });

  it("still broken jab nayi report khul chuki ho: us mein jurta hai", async () => {
    const old = (await send("saylani", { code: "PA-005", problemKey: "leak" })).body.token;
    await fix(saylani, old);
    const fresh = (await send("saylani", { code: "PA-005", problemKey: "leak" })).body.token;
    const res = await request(app).post(`${api}/public/track/${old}/still-broken`).send({ deviceId: device(), reason: "same" });
    expect(res.body).toEqual({ token: fresh, merged: true });
    expect((await track(old)).status).toBe("resolved");
    expect((await track(fresh)).affected).toBe(2);
  });

  it("manager naya banda chunta hai aur notes dekhta hai", async () => {
    const { token } = (await send("saylani", { code: "PA-008", problemKey: "no_water", note: "no water since Fajr" })).body;
    const manager = await signIn("manager@saylani.test");
    const id = (await byToken(saylani, token)).id;
    const tech = (await manager.get("/manage/team")).body.team.find((p: { role: string }) => p.role === "technician");
    expect((await manager.post(`/manage/reports/${id}/assign`, { assigneeId: tech.id })).body.report.status).toBe("assigned");
    const detail = (await manager.get(`/manage/reports/${id}`)).body;
    expect(detail.notes[0].note).toBe("no water since Fajr");
    expect((await track(token)).status).toBe("assigned");
  });
});

it("lawaris photo mit jati hai, lagi hui nahi", async () => {
  const lost = await uploadPhoto("saylani");
  const attached = await Photo.countDocuments({ orgId: saylani._id, state: "attached" });
  await removeAbandonedPhotos(-1000);
  expect(await Photo.findOne({ _id: lost, orgId: saylani._id })).toBeNull();
  expect(await Photo.countDocuments({ orgId: saylani._id, state: "attached" })).toBe(attached);
  expect(await ReportFollower.countDocuments({ orgId: saylani._id, isAffected: true })).toBeGreaterThan(0);
});

describe("organizations ki list (app ke liye)", () => {
  it("sirf chalti hui organizations, aur koi andar ki cheez nahi", async () => {
    const list = async () => (await request(app).get(`${api}/public/orgs`)).body.orgs;
    await Organization.updateOne({ _id: tankers._id }, { status: "active" });
    const all = await list();
    expect(all.map((o: { slug: string }) => o.slug).sort()).toEqual(["saylani", "tankers", "tayaba"]);
    expect(Object.keys(all[0]).sort()).toEqual(["acceptsReports", "areas", "brandColor", "features", "kinds", "name", "offer", "slug"]);
    await Organization.updateOne({ _id: tankers._id }, { status: "suspended" });
    expect((await list()).map((o: { slug: string }) => o.slug)).toEqual(["saylani", "tayaba"]);
    await Organization.updateOne({ _id: tankers._id }, { status: "active" });
  });
});

describe("map", () => {
  it("hides sample points once real ones have a location, and never sends anyone from a real point to a sample one", async () => {
    const map = async () => (await request(app).get(`${api}/public/orgs/saylani/map`)).body.pins as { code: string }[];
    expect((await map()).length).toBe(10);
    const base = { orgId: saylani._id, kind: "water_point" as const, areaKey: "korangi" };
    const [real] = await Asset.create([
      { ...base, code: "RO-901", name: "Real plant", location: { type: "Point" as const, coordinates: [67.13, 24.83] } },
      { ...base, code: "RO-902", name: "No location yet" },
    ]);
    expect((await map()).map((p) => p.code)).toEqual(["RO-901"]);
    expect(await nearestSafeAsset(saylani._id, real)).toBeNull();
    await Asset.deleteMany({ orgId: saylani._id, code: { $in: ["RO-901", "RO-902"] } });
  });
});
