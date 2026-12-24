// Sample data dalta hai:  npm run seed
// Sirf Tayaba jorna, baqi data ko chhue baghair:  npm run seed -- --tayaba
// Computer wale database ko mita kar dobara dalna:  npm run seed -- --reset
import { readFileSync } from "node:fs";
import mongoose from "mongoose";
import { config } from "../src/config";
import { connectDb, disconnectDb } from "../src/lib/db";
import { addSampleData, addTayaba, hasSampleData, hasTayaba } from "../src/sample-data";

const reset = process.argv.includes("--reset");
const onlyTayaba = process.argv.includes("--tayaba");
if (reset && onlyTayaba) throw new Error("--reset aur --tayaba aik sath nahi.");
const url = new URL(config.MONGODB_URI);
const isLocal = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) && !config.isProd;

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}

// Neeche wala password git mein hai, is liye live database par apna dena lazmi hai.
const password = process.env.SEED_PASSWORD || (isLocal ? "sample-only-1234" : "");
if (password.length < 12) stop("Live database ke liye SEED_PASSWORD do (kam az kam 12 huroof).");
if (reset && !isLocal) stop("--reset sirf is computer ke database par chalta hai.");
if (reset && url.pathname !== "/paani_alert_dev") stop("--reset sirf paani_alert_dev par chalta hai.");

await connectDb();
if (reset) {
  await mongoose.connection.db!.dropDatabase();
  await disconnectDb();
  await connectDb();
}
if (await (onlyTayaba ? hasTayaba() : hasSampleData())) {
  await disconnectDb();
  stop("Sample data pehle se hai. Dobara dalne ke liye: npm run seed -- --reset");
}
const picture = (name: string) => readFileSync(new URL(`../../web/public/images/${name}.jpg`, import.meta.url));
const options = { local: isLocal, pictures: { before: picture("tap-leaking"), after: picture("tap-fixed") } };
await (onlyTayaba ? addTayaba(password, options) : addSampleData(password, options));
console.log(onlyTayaba ? "Tayaba (demo) ban gaya: /o/tayaba/p/TW-001" : "Sample data dal gaya: /o/saylani/p/PA-001, /o/tankers/p/KHI-014 aur /o/tayaba/p/TW-001");
await disconnectDb();
