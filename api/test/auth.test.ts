import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Asset, Membership, Organization, Report, Session, User } from "../src/models";
import { api, app, PASSWORD, send, signIn, startDb, stopDb } from "./setup";

beforeAll(async () => void (await startDb()));
afterAll(stopDb);

const login = (email: string, password = PASSWORD, extra = {}) =>
  request(app).post(`${api}/auth/login`).send({ email, password, ...extra });

describe("organizations ka data alag", () => {
  it("orgId ke baghair query chalti hi nahi", async () => {
    await expect(Report.find({})).rejects.toThrow(/without orgId/);
    await expect(Report.findOne({ orgId: undefined })).rejects.toThrow(/without orgId/);
    await expect(Report.find({ orgId: { $ne: null } } as never)).rejects.toThrow(/without orgId/);
    await expect(Report.findById("0".repeat(24))).rejects.toThrow(/without orgId/);
    await expect(Report.updateMany({}, { isOpen: false })).rejects.toThrow(/without orgId/);
    await expect(Report.deleteMany({})).rejects.toThrow(/without orgId/);
    await expect(Report.countDocuments({})).rejects.toThrow(/without orgId/);
    await expect(Report.aggregate([{ $match: {} }])).rejects.toThrow(/without orgId/);
  });

  it("doosri organization ki har cheez par 404, aur kuch badalta nahi", async () => {
    await send("tankers", { code: "KHI-014", problemKey: "truck_no_show" });
    const tankers = (await Organization.findOne({ slug: "tankers" }))!;
    const saylani = (await Organization.findOne({ slug: "saylani" }))!;
    const theirs = (await Report.findOne({ orgId: tankers._id, isOpen: true, status: "assigned" }))!;
    const theirTech = (await Membership.findOne({ orgId: tankers._id, role: "technician" }))!;
    const ourReport = (await Report.findOne({ orgId: saylani._id, isOpen: true }))!;

    const manager = await signIn("manager@saylani.test");
    const tech = await signIn("tech1@saylani.test");
    const answers = await Promise.all([
      manager.get(`/manage/reports/${theirs.id}`),
      manager.post(`/manage/reports/${theirs.id}/assign`, { assigneeId: theirTech.id }),
      manager.post(`/manage/reports/${theirs.id}/resolve`, { answerText: "x" }),
      manager.post(`/manage/reports/${ourReport.id}/assign`, { assigneeId: theirTech.id }), // apni report, un ka banda
      tech.get(`/tech/jobs/${theirs.id}`),
      tech.post(`/tech/jobs/${theirs.id}/resolve`, { answerText: "x" }),
      request(app).post(`${api}/public/orgs/saylani/reports/${theirs.id}/me-too`).send({ deviceId: crypto.randomUUID() }),
    ]);
    expect(answers.map((a) => a.status)).toEqual([404, 404, 404, 404, 404, 404, 409]);
    const after = (await Report.findOne({ _id: theirs._id, orgId: tankers._id }))!;
    expect([after.isOpen, after.affectedCount]).toEqual([true, theirs.affectedCount]);
  });

  it("lists mein sirf apna data, chahe body ya query mein kuch bhi likho", async () => {
    const manager = await signIn("manager@saylani.test");
    const tankers = (await Organization.findOne({ slug: "tankers" }))!;
    const [reports, assets, team] = await Promise.all([
      manager.get(`/manage/reports?orgId=${tankers.id}`), manager.get("/manage/assets"), manager.get("/manage/team"),
    ]);
    const ours = new Set((await Asset.find({ orgId: (await Organization.findOne({ slug: "saylani" }))!._id })).map((a) => a.id));
    expect(reports.body.reports.length).toBeGreaterThan(0);
    expect(reports.body.reports.every((r: { assetId: string }) => ours.has(r.assetId))).toBe(true);
    expect(assets.body.assets).toHaveLength(10);
    expect(team.body.team).toHaveLength(4);
  });
});

describe("login", () => {
  it("ghalat password aur na-maujood email ka jawab aik jaisa", async () => {
    const [a, b] = await Promise.all([login("manager@saylani.test", "wrong"), login("nobody@saylani.test")]);
    expect(a.status).toBe(401);
    expect(a.body).toEqual(b.body);
  });

  it("web ko sirf httpOnly cookie milti hai, token body mein nahi", async () => {
    const res = await login("manager@saylani.test");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ role: "manager", org: { slug: "saylani" } });
    expect(JSON.stringify(res.body)).not.toMatch(/token/i);
    const cookies = res.get("Set-Cookie")!;
    expect(cookies).toHaveLength(2);
    expect(cookies.every((c) => /HttpOnly/i.test(c) && /SameSite=Lax/i.test(c))).toBe(true);

    const cookie = cookies.map((c) => c.split(";")[0]).join("; ");
    const assign = () => request(app).post(`${api}/manage/reports/${"0".repeat(24)}/assign`).set("Cookie", cookie).send({ assigneeId: "0".repeat(24) });
    expect((await assign()).status).toBe(403); // doosri website se aayi request
    expect((await assign().set("x-paani", "1")).status).toBe(404);
  });

  it("role ke baghair darwaza band", async () => {
    const tech = await signIn("tech1@saylani.test");
    const manager = await signIn("manager@saylani.test");
    expect((await request(app).get(`${api}/manage/reports`)).status).toBe(401);
    expect((await tech.get("/manage/reports")).status).toBe(403);
    expect((await manager.get("/tech/jobs")).status).toBe(403);
  });

  it("disable kiya hua banda foran bahar, aur pending ko kaam nahi dikhta", async () => {
    const tech = await signIn("tech2@saylani.test");
    expect((await tech.get("/tech/jobs")).status).toBe(200);
    const user = (await User.findOne({ email: "tech2@saylani.test" }))!;
    const orgId = (await Organization.findOne({ slug: "saylani" }))!._id;
    for (const status of ["disabled", "pending"] as const) {
      await Membership.updateOne({ orgId, userId: user._id }, { status });
      const res = await tech.get("/tech/jobs");
      expect([res.status, res.body.error.code]).toEqual([403, `member_${status}`]);
    }
  });

  it("refresh token aik dafa chalta hai, purana dobara aaye to sab band", async () => {
    const { refreshToken } = await signIn("owner@saylani.test");
    const refresh = (token: string) => request(app).post(`${api}/auth/refresh`).set("x-client", "app").send({ refreshToken: token });
    const first = await refresh(refreshToken);
    expect(first.status).toBe(200);
    expect(first.body.refreshToken).not.toBe(refreshToken);
    // Foran dobara: do tab. Naya access milta hai, naya refresh nahi.
    const twin = await refresh(refreshToken);
    expect([twin.status, twin.body.refreshToken]).toEqual([200, undefined]);
    await Session.updateMany({}, { rotatedAt: new Date(Date.now() - 60_000) });
    expect((await refresh(refreshToken)).status).toBe(401);
    expect((await refresh(first.body.refreshToken)).status).toBe(401);
  });

  it("ruki hui organization ka staff andar nahi aa sakta", async () => {
    const manager = await signIn("manager@tankers.test");
    await Organization.updateOne({ slug: "tankers" }, { status: "suspended" });
    expect((await manager.get("/manage/reports")).status).toBe(403);
    expect((await login("manager@tankers.test")).status).toBe(403);
    expect((await login("manager@tankers.test", "wrong")).status).toBe(401);
    await Organization.updateOne({ slug: "tankers" }, { status: "active" });
  });
});
