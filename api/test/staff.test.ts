import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { config } from "../src/config";
import { devOutbox } from "../src/lib/email";
import { AuditLog, Membership, Organization, Report, RequestGroup, User, WaterRequest } from "../src/models";
import { hashPassword } from "../src/modules/auth";
import { sendReminders } from "../src/modules/report-service";
import { forgetOldPhones } from "../src/modules/requests";
import { agent, api, app, device, PASSWORD, send, signIn, startDb, stopDb, track, uploadPhoto } from "./setup";

beforeAll(async () => {
  await startDb();
  await User.create({ email: "root@paani.test", fullName: "Root", passwordHash: await hashPassword(PASSWORD), isPlatformOwner: true });
});
afterAll(stopDb);
afterEach(() => void vi.unstubAllGlobals());

const org = async (slug: string) => (await Organization.findOne({ slug }))!;
const app_ = (path: string, body: object) => request(app).post(api + path).set("x-client", "app").send(body);
const reportId = async (token: string) => (await Report.findOne({ trackingToken: token }).setOptions({ skipTenant: true }))!.id as string;
const wait = async <T>(read: () => T | undefined): Promise<T> => {
  for (let i = 0; i < 100; i++) {
    const value = read();
    if (value !== undefined) return value;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error("timed out");
};
const codeFor = async (email: string) => (await wait(() => devOutbox.filter((m) => m.to === email && /code is/.test(m.text)).at(-1))).text.match(/\d{6}/)![0];

describe("doosri organization ka data naye raaston se bhi band", () => {
  it("team, points, requests aur kaam: sab 404, aur kuch nahi badalta", async () => {
    const saylani = await org("saylani");
    const theirTech = (await Membership.findOne({ orgId: saylani._id, role: "technician" }))!;
    const mine = await signIn("manager@saylani.test");
    const point = (await mine.get("/manage/assets")).body.assets[0];
    const asked = await request(app).post(`${api}/public/orgs/saylani/requests`)
      .send({ deviceId: device(), kind: "water_point", areaKey: "malir", landmark: "Clinic", people: "Under 100", phone: "0300 1234567" });
    expect(asked.status).toBe(201);
    const group = (await RequestGroup.findOne({ orgId: saylani._id }))!;
    const job = await reportId((await send("saylani", { code: "PA-002", problemKey: "leak" })).body.token);

    const other = await signIn("owner@tankers.test");
    const otherTech = await signIn("dispatcher1@tankers.test");
    const answers = await Promise.all([
      other.patch(`/manage/team/${theirTech.id}`, { status: "disabled" }),
      other.patch(`/manage/assets/${point.id}`, { name: "x" }),
      other.post(`/manage/requests/${group.id}/status`, { status: "visit" }),
      other.post(`/manage/requests/${group.id}/asset`, { assetId: point.id }),
      other.post(`/manage/reports/${job}/part-sent`),
      otherTech.post(`/tech/jobs/${job}/help`, { reason: "unavailable" }),
    ]);
    expect(answers.map((a) => a.status)).toEqual([404, 404, 404, 404, 409, 404]);
    expect((await Membership.findOne({ _id: theirTech._id, orgId: saylani._id }))!.status).toBe("active");
    expect(JSON.stringify((await other.get("/manage/requests")).body)).not.toContain("0300");
    expect(JSON.stringify((await other.get("/manage/overview")).body)).not.toContain("PA-0");
  });

  it("har role sirf apni jagah", async () => {
    const [manager, tech, owner, root] = await Promise.all(["manager@saylani.test", "tech1@saylani.test", "owner@saylani.test", "root@paani.test"].map(signIn));
    const status = async (who: typeof manager, path: string) => (await who.get(path)).status;
    expect(await Promise.all(["/manage/overview", "/tech/jobs", "/org/settings", "/platform/orgs"].map((p) => status(manager, p)))).toEqual([200, 403, 403, 403]);
    expect(await Promise.all(["/manage/overview", "/tech/jobs", "/org/settings", "/platform/orgs"].map((p) => status(tech, p)))).toEqual([403, 200, 403, 403]);
    expect(await Promise.all(["/manage/overview", "/tech/jobs", "/org/settings", "/platform/orgs"].map((p) => status(owner, p)))).toEqual([200, 403, 200, 403]);
    expect(await Promise.all(["/manage/overview", "/tech/jobs", "/org/settings", "/platform/orgs"].map((p) => status(root, p)))).toEqual([403, 403, 403, 200]);
  });
});

describe("technician", () => {
  it("part chahiye: kaam usi ka, ghari wahi, part raste mein", async () => {
    const tech = await signIn("tech1@saylani.test");
    const manager = await signIn("manager@saylani.test");
    const { token } = (await send("saylani", { code: "PA-007", problemKey: "leak" })).body;
    const id = await reportId(token);
    const before = await track(token);
    expect((await tech.post(`/tech/jobs/${id}/help`, { reason: "part" })).status).toBe(400);
    const asked = await tech.post(`/tech/jobs/${id}/help`, { reason: "part", note: "Tap washer" });
    expect(asked.body.job).toMatchObject({ status: "assigned", dueAt: before.dueAt, help: { reason: "part", note: "Tap washer", partSentAt: null } });
    const sent = await manager.post(`/manage/reports/${id}/part-sent`);
    expect(sent.body.report.help.partSentAt).toBeTruthy();
    expect((await manager.post(`/manage/reports/${id}/part-sent`)).status).toBe(409);
    // Aam bande ko part ya technician ka kuch pata nahi chalta
    expect(JSON.stringify(await track(token))).not.toMatch(/washer|Technician 1/i);
  });

  it("available nahi: kaam manager ke paas, khud kisi aur ko nahi jata", async () => {
    const tech = await signIn("tech1@saylani.test");
    const manager = await signIn("manager@saylani.test");
    const id = await reportId((await send("saylani", { code: "PA-002", problemKey: "power" })).body.token);
    await tech.post(`/tech/jobs/${id}/help`, { reason: "unavailable" });
    expect((await tech.get(`/tech/jobs/${id}`)).status).toBe(404);
    await tech.patch("/tech/availability", { isAvailable: false });
    await tech.patch("/tech/availability", { isAvailable: true });
    const { report, events } = (await manager.get(`/manage/reports/${id}`)).body;
    expect(report).toMatchObject({ status: "new", needsManager: true, assigneeId: null });
    expect(events.map((e: { type: string }) => e.type)).toEqual(["created", "assigned", "help"]);
    const other = (await manager.get("/manage/team")).body.team.find((t: { name: string }) => t.name === "Bilal Baloch");
    const given = await manager.post(`/manage/reports/${id}/assign`, { assigneeId: other.id });
    expect(given.body.report).toMatchObject({ status: "assigned", assigneeName: "Bilal Baloch", needsManager: false, help: null });
  });

  it("driver ki shikayat dispatcher tak khud nahi jati, na wapas available hone par", async () => {
    const { token } = (await send("tankers", { code: "KHI-014", problemKey: "truck_money" })).body;
    const dispatcher = await signIn("dispatcher1@tankers.test");
    await dispatcher.patch("/tech/availability", { isAvailable: true });
    expect((await track(token)).status).toBe("new");
    expect((await dispatcher.get("/tech/jobs")).body.jobs.map((j: { problemKey: string }) => j.problemKey)).not.toContain("truck_money");
  });

  it("yaad dihani aik dafa", async () => {
    const saylani = await org("saylani");
    const id = await reportId((await send("saylani", { code: "PA-001", problemKey: "power" })).body.token);
    await sendReminders(Date.now() + 100 * 3_600_000);
    await sendReminders(Date.now() + 100 * 3_600_000);
    expect((await Report.findOne({ _id: id, orgId: saylani._id }))!.reminded).toEqual(["late"]);
  });
});

describe("team", () => {
  it("sign up, email code, manager ki ijazat, phir ruka hua kaam khud mil jata hai", async () => {
    const waiting = (await send("saylani", { code: "PA-009", problemKey: "leak" })).body.token; // Nazimabad mein koi technician nahi
    expect((await track(waiting)).status).toBe("new");
    const email = "new.tech@saylani.test";
    const signup = await app_("/auth/signup", { orgSlug: "saylani", fullName: "New Tech", email, password: PASSWORD, areaKeys: ["nazimabad"] });
    expect(signup.status).toBe(201);
    expect(await User.exists({ email })).toBeNull(); // code se pehle account nahi
    const verified = await app_("/auth/verify-email", { id: signup.body.id, code: await codeFor(email) });
    expect(verified.body).toMatchObject({ role: "technician", status: "pending" });
    const tech = agent(verified.body);
    expect((await tech.get("/tech/jobs")).body.error.code).toBe("member_pending");

    const manager = await signIn("manager@saylani.test");
    const row = (await manager.get("/manage/team")).body.team.find((t: { status: string }) => t.status === "pending");
    expect((await manager.patch(`/manage/team/${row.id}`, { status: "active" })).status).toBe(204);
    expect((await track(waiting)).status).toBe("assigned");
    expect((await tech.get("/tech/jobs")).body.jobs).toHaveLength(1);

    // Hatate hi foran bahar, aur kaam wapas
    await manager.patch(`/manage/team/${row.id}`, { status: "disabled" });
    expect((await tech.get("/tech/jobs")).body.error.code).toBe("member_disabled");
    expect((await track(waiting)).status).toBe("new");
  });

  it("code 5 ghalat koshishon ke baad sahi ho kar bhi nahi chalta", async () => {
    const email = "guess@saylani.test";
    const { id } = (await app_("/auth/signup", { orgSlug: "saylani", fullName: "Guess", email, password: PASSWORD, areaKeys: ["malir"] })).body;
    const code = await codeFor(email);
    const wrong = code === "000000" ? "000001" : "000000";
    await Promise.all(Array.from({ length: 5 }, () => app_("/auth/verify-email", { id, code: wrong })));
    expect((await app_("/auth/verify-email", { id, code })).status).toBe(400);
  });

  it("invite: manager sirf technician bula sakta hai, link aik dafa chalta hai", async () => {
    const manager = await signIn("manager@saylani.test");
    expect((await manager.post("/manage/invites", { email: "boss@x.test", role: "manager" })).status).toBe(403);
    const { path } = (await manager.post("/manage/invites", { email: "tech9@x.test", role: "technician", areaKeys: ["orangi"] })).body;
    const invite = `/auth/invites/${path.split("/").pop()}`;
    expect((await request(app).get(api + invite)).body).toMatchObject({ email: "tech9@x.test", orgName: "Saylani", hasAccount: false });
    expect((await app_(`${invite}/accept`, { fullName: "Tech Nine", password: "short" })).status).toBe(400);
    expect((await app_(`${invite}/accept`, { fullName: "Tech Nine", password: PASSWORD })).body).toMatchObject({ role: "technician", status: "active" });
    // Orangi mein pehle koi nahi tha: intezar karta kaam foran mile
    const jobs = (await (await signIn("tech9@x.test")).get("/tech/jobs")).body.jobs;
    expect(jobs.map((j: { asset: { code: string } }) => j.asset.code)).toContain("PA-005");
    expect((await app_(`${invite}/accept`, { fullName: "Again", password: PASSWORD })).status).toBe(404);
  });

  it("invite ka link pehle se bane account ka password nahi badal sakta", async () => {
    const owner = await signIn("owner@tankers.test");
    const { path } = (await owner.post("/manage/invites", { email: "manager@saylani.test", role: "manager" })).body;
    const accept = `/auth/invites/${path.split("/").pop()}/accept`;
    expect((await app_(accept, { fullName: "Thief", password: "another-password" })).status).toBe(401);
    expect((await app_(accept, { password: PASSWORD })).body.org.slug).toBe("tankers");
    const choose = await app_("/auth/login", { email: "manager@saylani.test", password: PASSWORD });
    expect(choose.body.error.code).toBe("choose_org");
    // baqi tests ke liye wapas
    await Membership.deleteOne({ orgId: (await org("tankers"))._id, userId: (await User.findOne({ email: "manager@saylani.test" }))!._id });
  });

  it("manager doosre manager, owner ya khud ko nahi badal sakta", async () => {
    const manager = await signIn("manager@saylani.test");
    const { team } = (await manager.get("/manage/team")).body as { team: { id: string; role: string; isMe: boolean }[] };
    expect((await manager.patch(`/manage/team/${team.find((t) => t.role === "org_owner")!.id}`, { status: "disabled" })).status).toBe(403);
    expect((await manager.patch(`/manage/team/${team.find((t) => t.isMe)!.id}`, { status: "disabled" })).status).toBe(400);
  });

  it("password reset purane sab login band kar deta hai", async () => {
    const old = await signIn("tech2@saylani.test");
    const { id } = (await app_("/auth/forgot", { email: "tech2@saylani.test" })).body;
    expect((await app_("/auth/forgot", { email: "nobody@x.test" })).status).toBe(201);
    expect(devOutbox.some((m) => m.to === "nobody@x.test")).toBe(false);
    expect((await app_("/auth/reset", { id, code: await codeFor("tech2@saylani.test"), password: "brand-new-pass" })).status).toBe(204);
    expect((await old.get("/tech/jobs")).status).toBe(401);
    expect((await app_("/auth/login", { email: "tech2@saylani.test", password: "brand-new-pass" })).status).toBe(200);
  });
});

describe("points", () => {
  it("agla code khud, dohra code nahi, aur import mein kharab line baqi ko nahi rokti", async () => {
    const manager = await signIn("manager@saylani.test");
    expect((await manager.get("/manage/assets")).body.nextCode.water_point).toBe("PA-011");
    const good = { kind: "water_point", code: "PA-011", name: "New", areaKey: "malir", lat: 24.9, lng: 67.2 };
    expect((await manager.post("/manage/assets", { ...good, lat: null })).status).toBe(400);
    expect((await manager.post("/manage/assets", good)).status).toBe(201);
    expect((await manager.post("/manage/assets", good)).body.error.code).toBe("code_used");
    const imported = await manager.post("/manage/assets/import", { rows: [{ ...good, code: "PA-012" }, { ...good, code: "PA-011" }, { ...good, code: "PA-013", areaKey: "nowhere" }] });
    expect(imported.body).toMatchObject({ added: 1, errors: [{ row: 2 }, { row: 3 }] });
  });
});

describe("requests", () => {
  const ask = (extra: object = {}) =>
    request(app).post(`${api}/public/orgs/saylani/requests`)
      .send({ deviceId: device(), kind: "water_point", areaKey: "baldia", landmark: "School", people: "100 to 500", source: "Tanker", phone: "+92 300 1234567", ...extra });

  it("aik ilaqa aik group, aik phone aik ginti, wajah ke baghair inkaar nahi", async () => {
    const phone = device();
    const [a] = await Promise.all([ask({ deviceId: phone }), ask(), ask()]);
    expect((await ask({ deviceId: phone, landmark: "Mosque" })).body.token).toBe(a.body.token);
    const manager = await signIn("manager@saylani.test");
    const group = (await manager.get("/manage/requests")).body.groups.find((g: { areaKey: string }) => g.areaKey === "baldia");
    expect(group.count).toBe(3);
    expect(group.requests[0].phone).toBe("+923001234567");
    const status = (body: object) => manager.post(`/manage/requests/${group.id}/status`, body);
    expect((await status({ status: "approved" })).status).toBe(409); // marhala chhor kar nahi
    expect((await status({ status: "declined" })).status).toBe(400);
    expect((await status({ status: "declined", reason: "A plant opens nearby in March" })).status).toBe(204);
    const seen = (await request(app).get(`${api}/public/requests/${a.body.token}`)).body;
    expect(seen).toMatchObject({ status: "declined", reason: "A plant opens nearby in March", count: 3 });
    expect(JSON.stringify(seen)).not.toContain("300123");

    await forgetOldPhones(Date.now() + 91 * 86_400_000);
    expect(await WaterRequest.countDocuments({ orgId: (await org("saylani"))._id, groupId: group.id, phone: { $ne: null } })).toBe(0);
  });
});

describe("organization ki apni offer", () => {
  const ask = (slug: string, extra: object = {}) =>
    request(app).post(`${api}/public/orgs/${slug}/requests`)
      .send({ deviceId: device(), kind: "water_point", areaKey: "layyah", landmark: "School", people: "Under 100", phone: "03001234567", ...extra });

  it("Tayaba facility deti hai, Saylani plant, aur darkhwast apni hi organization ko dikhti hai", async () => {
    expect((await request(app).get(`${api}/public/orgs/tayaba`)).body.offer).toMatchObject({ name: "water facility", choices: ["Solar water point", "H2O Wheels", "Not sure"] });
    expect((await request(app).get(`${api}/public/orgs/saylani`)).body.offer).toEqual({ name: "water plant", short: "plant", choices: [] });
    expect((await ask("tayaba")).status).toBe(400);
    expect((await ask("tayaba", { need: "Gold tap" })).status).toBe(400);
    const sent = await ask("tayaba", { need: "Solar water point" });
    expect(sent.status).toBe(201);
    expect((await request(app).get(`${api}/public/requests/${sent.body.token}`)).body).toMatchObject({ need: "Solar water point", offer: { short: "facility" }, orgSlug: "tayaba" });

    const mine = (await (await signIn("manager@tayaba.test")).get("/manage/requests")).body;
    expect(mine.offer.short).toBe("facility");
    expect(mine.groups.find((g: { areaKey: string }) => g.areaKey === "layyah").requests[0].need).toBe("Solar water point");
    const theirs = (await (await signIn("manager@saylani.test")).get("/manage/requests")).body;
    expect(theirs.groups.some((g: { areaKey: string }) => g.areaKey === "layyah")).toBe(false);
  });
});

describe("settings aur super admin", () => {
  it("feature off karo to API bhi mana karti hai", async () => {
    const owner = await signIn("owner@saylani.test");
    const { features } = (await owner.get("/org/settings")).body;
    await owner.patch("/org/settings", { features: [] });
    const answers = await Promise.all([
      request(app).get(`${api}/public/orgs/saylani/map`),
      request(app).post(`${api}/public/orgs/saylani/requests`).send({ deviceId: device(), kind: "water_point", areaKey: "malir", landmark: "Clinic", people: "Under 100", phone: "03001234567" }),
      owner.get("/manage/requests"),
      app_("/auth/signup", { orgSlug: "saylani", fullName: "Nope", email: "nope@x.test", password: PASSWORD, areaKeys: ["malir"] }),
    ]);
    expect(answers.map((a) => a.status)).toEqual([404, 403, 403, 403]);
    await owner.patch("/org/settings", { features });
    expect((await request(app).get(`${api}/public/orgs/saylani/map`)).body.pins.length).toBeGreaterThan(0);
  });

  it("target badalne se purani report ka waqt nahi badalta, aur masla mit nahi jata", async () => {
    const owner = await signIn("owner@saylani.test");
    const old = await track((await send("saylani", { code: "PA-010", problemKey: "leak" })).body.token);
    const { problems } = (await owner.get("/org/settings")).body;
    const changed = problems.filter((p: { key: string }) => p.key !== "power").map((p: { key: string }) => (p.key === "leak" ? { ...p, targetHours: 24 } : p));
    const after = await owner.patch("/org/settings", { problems: [...changed, { kind: "water_point", label: "Bad smell", targetHours: 48, isOn: true }] });
    expect(after.body.problems.find((p: { key: string }) => p.key === "power").isOn).toBe(false);
    expect(after.body.problems.find((p: { key: string }) => p.key === "bad_smell")).toMatchObject({ closeWith: "photo", targetHours: 48 });
    expect(old.targetHours).toBe(72);
    expect((await send("saylani", { code: "PA-010", problemKey: "power" })).status).toBe(400);
    await owner.patch("/org/settings", { problems });
  });

  it("status wale rang aur istemal mein ilaqa nahi hataye ja sakte", async () => {
    const owner = await signIn("owner@saylani.test");
    expect((await owner.patch("/org/settings", { brandColor: "#D91C33" })).status).toBe(400);
    const { areas } = (await owner.get("/org/settings")).body;
    expect((await owner.patch("/org/settings", { areas: areas.slice(1) })).body.error.code).toBe("area_used");
    expect((await owner.patch("/org/settings", { features: ["ride", "hack"] })).status).toBe(400);
  });

  it("nayi organization form se: banao, owner aaye, ilaqa aur point jore, report aa jaye", async () => {
    const root = await signIn("root@paani.test");
    const made = await root.post("/platform/orgs", { name: "Sample Schools", slug: "schools", brandColor: "#3A4A6B", kinds: ["water_point"], ownerEmail: "head@schools.test" });
    expect(made.status).toBe(201);
    expect((await root.post("/platform/orgs", { name: "Copy", slug: "schools", brandColor: "#3A4A6B", kinds: ["truck"], ownerEmail: "x@schools.test" })).body.error.code).toBe("address_used");
    expect((await send("schools", { code: "PA-001", problemKey: "leak" })).status).toBe(403); // abhi setup

    const joined = await app_(`/auth${made.body.invite.path.replace("/invite", "/invites")}/accept`, { fullName: "Head", password: PASSWORD });
    const owner = agent(joined.body);
    const { areas } = (await owner.patch("/org/settings", { areas: [{ name: "Block A" }] })).body;
    expect((await owner.post("/manage/assets", { kind: "water_point", code: "PA-001", name: "Gate", areaKey: areas[0].key, lat: 24.9, lng: 67 })).status).toBe(201);
    expect((await send("schools", { code: "PA-001", problemKey: "leak" })).status).toBe(201);
    expect((await owner.get("/manage/overview")).body.open).toHaveLength(1);

    // Rok do: nayi report aur staff band, purana tracking link chalta rahe
    const { token } = (await send("schools", { code: "PA-001", problemKey: "filter" })).body;
    await root.post(`/platform/orgs/${made.body.org.id}/suspend`);
    expect([(await send("schools", { code: "PA-001", problemKey: "leak" })).status, (await owner.get("/manage/overview")).status, (await request(app).get(`${api}/public/track/${token}`)).status]).toEqual([403, 403, 200]);
  });

  it("super admin ko ginti milti hai, photo, note ya token nahi", async () => {
    const root = await signIn("root@paani.test");
    const text = JSON.stringify((await root.get("/platform/orgs")).body);
    expect(text).toContain('"open":');
    expect(text).not.toMatch(/photo|token|note|phone|@/i);
    expect(await AuditLog.countDocuments({ orgId: (await org("schools"))._id })).toBeGreaterThan(1);
  });
});

describe("photo ki tajweez", () => {
  const analyze = (id: string) => request(app).post(`${api}/public/orgs/saylani/photos/${id}/analyze`).send({ code: "PA-001" });
  const answer = (body: unknown, ok = true) => vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status: ok ? 200 : 500 })));
  const says = (problem: string) => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ problem }) }] } }] });

  it("key na ho, AI fail ho ya bakwas bole: hamesha 200 aur null", async () => {
    expect((await analyze(await uploadPhoto("saylani", "a"))).body).toEqual({ problemKey: null });
    config.GEMINI_API_KEY = "test-key";
    try {
      answer({}, false);
      expect((await analyze(await uploadPhoto("saylani", "b"))).body).toEqual({ problemKey: null });
      answer(says("delete_everything"));
      expect((await analyze(await uploadPhoto("saylani", "c"))).body).toEqual({ problemKey: null });
      answer(says("dirty_water"));
      const photo = await uploadPhoto("saylani", "d");
      expect((await analyze(photo)).body).toEqual({ problemKey: "dirty_water" });
      expect((await analyze(photo)).body).toEqual({ problemKey: null }); // aik photo, aik dafa
    } finally {
      config.GEMINI_API_KEY = undefined;
    }
  });
});
