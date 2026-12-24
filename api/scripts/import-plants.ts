// Asli jaghein database mein dalta hai. Saylani:  npm run import-plants   Tayaba:  npm run import-plants -- tayaba
// Dobara chalana mehfooz hai: jo code pehle se hai us ka naam ya jagah nahi badalti, sirf khali jagah bharti hai.
// Jis plant ki jagah sabit nahi, woh baghair location ke jata hai: list mein dikhta hai, map par nahi.
import { readFileSync } from "node:fs";
import { connectDb, disconnectDb } from "../src/lib/db";
import { Asset, Organization } from "../src/models";

function parseCsv(text: string) {
  const rows: string[][] = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const row = rows[rows.length - 1];
    if (quoted) {
      if (c !== '"') row[row.length - 1] += c;
      else if (text[i + 1] === '"') row[row.length - 1] += text[++i];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") row.push("");
    else if (c === "\n") rows.push([""]);
    else if (c !== "\r") row[row.length - 1] += c;
  }
  const [head, ...body] = rows.filter((r) => r.length > 1);
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}

const FILES: Record<string, string> = { saylani: "saylani-plants.csv", tayaba: "tayaba-facilities.csv" };
const slugArg = process.argv[2] ?? "saylani";
if (!FILES[slugArg]) throw new Error(`Yeh nahi pata: ${slugArg}. Chalne wale: ${Object.keys(FILES).join(", ")}`);
const plants = parseCsv(readFileSync(new URL(`../../data/${FILES[slugArg]}`, import.meta.url), "utf8"));
const place = (p: Record<string, string>) => (p.lat && p.lng ? { type: "Point" as const, coordinates: [Number(p.lng), Number(p.lat)] } : undefined);
const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

await connectDb();
const org = await Organization.findOne({ slug: slugArg });
if (!org) {
  console.error(`${slugArg} organization nahi mili. Pehle: npm run seed${slugArg === "tayaba" ? " -- --tayaba" : ""}`);
  await disconnectDb();
  process.exit(1);
}
const orgId = org._id;

const keys = new Map(org.areas.map((a) => [a.name.toLowerCase(), a.key]));
const fresh = [...new Set(plants.map((p) => p.area))].filter((name) => !keys.has(name.toLowerCase())).map((name) => ({ key: slug(name), name }));
for (const a of fresh) keys.set(a.name.toLowerCase(), a.key);
if (fresh.length) await Organization.updateOne({ _id: orgId }, { $push: { areas: { $each: fresh } } });

const added = await Asset.bulkWrite(
  plants.map((p) => ({
    updateOne: {
      filter: { orgId, code: p.code },
      update: { $setOnInsert: { kind: "water_point" as const, name: p.name, areaKey: keys.get(p.area.toLowerCase())!, isSample: false, isActive: true, ...(place(p) && { location: place(p) }) } },
      upsert: true,
    },
  })),
);
const placed = plants.filter(place);
const filled = await Asset.bulkWrite(placed.map((p) => ({ updateOne: { filter: { orgId, code: p.code, location: { $exists: false } }, update: { $set: { location: place(p) } } } })));

console.log(`${added.upsertedCount} naye plants, ${filled.modifiedCount} ki jagah bhari, ${fresh.length} naye areas. Map par: ${await Asset.countDocuments({ orgId, isSample: false, location: { $exists: true } })}`);
await disconnectDb();
