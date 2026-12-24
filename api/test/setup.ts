import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import request from "supertest";
import { createApp } from "../src/app";
import { connectDb, disconnectDb } from "../src/lib/db";
import { addSampleData } from "../src/sample-data";

export const PASSWORD = "test-password-123";
export const app = createApp();
export const api = "/api/v1";
export const device = () => randomUUID();

// Har test file ka apna database, jo aakhir mein mit jata hai.
export async function startDb() {
  await connectDb(`mongodb://127.0.0.1:27017/paani_alert_test_${randomUUID().slice(0, 8)}`);
  return addSampleData(PASSWORD);
}
export async function stopDb() {
  if (!mongoose.connection.name.startsWith("paani_alert_test_")) throw new Error("not a test database");
  await mongoose.connection.dropDatabase();
  await disconnectDb();
}

// Sab se chhoti JPEG jaisi file, EXIF ke sath
export function jpeg(tag = "x") {
  const part = (marker: number, body: string) => {
    const head = Buffer.from([0xff, marker, 0, 0]);
    head.writeUInt16BE(body.length + 2, 2);
    return Buffer.concat([head, Buffer.from(body)]);
  };
  return Buffer.concat([
    Buffer.from([0xff, 0xd8]), part(0xe0, "JFIF"), part(0xe1, "Exif GPS 24.83 67.13"), part(0xda, "scan"), Buffer.from(tag), Buffer.from([0xff, 0xd9]),
  ]);
}

export async function uploadPhoto(slug: string, tag?: string): Promise<string> {
  const res = await request(app).post(`${api}/public/orgs/${slug}/photos`).attach("photo", jpeg(tag), "a.jpg");
  if (res.status !== 201) throw new Error(`upload ${res.status}`);
  return res.body.id;
}

export const send = (slug: string, body: object) =>
  request(app).post(`${api}/public/orgs/${slug}/reports`).send({ deviceId: device(), ...body });

export const track = async (token: string) => (await request(app).get(`${api}/public/track/${token}`)).body;

// App ki tarah login: Authorization header lagane wala agent
export async function signIn(email: string) {
  const res = await request(app).post(`${api}/auth/login`).set("x-client", "app").send({ email, password: PASSWORD });
  if (res.status !== 200) throw new Error(`login ${res.status} ${JSON.stringify(res.body)}`);
  return agent(res.body);
}

export function agent(tokens: { accessToken: string; refreshToken: string }) {
  const auth = `Bearer ${tokens.accessToken}`;
  return {
    get: (path: string) => request(app).get(api + path).set("Authorization", auth),
    post: (path: string, body: object = {}) => request(app).post(api + path).set("Authorization", auth).send(body),
    patch: (path: string, body: object = {}) => request(app).patch(api + path).set("Authorization", auth).send(body),
    del: (path: string) => request(app).delete(api + path).set("Authorization", auth),
    upload: (path: string) => request(app).post(api + path).set("Authorization", auth).attach("photo", jpeg("repair"), "a.jpg"),
    refreshToken: tokens.refreshToken,
  };
}
