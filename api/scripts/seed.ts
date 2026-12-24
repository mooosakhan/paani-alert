// Sample data dalta hai:  npm run seed
// Computer wale database ko mita kar dobara dalna:  npm run seed -- --reset
import mongoose from "mongoose";
import { config } from "../src/config";
import { connectDb, disconnectDb } from "../src/lib/db";
import { addSampleData, hasSampleData } from "../src/sample-data";

const reset = process.argv.includes("--reset");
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
if (await hasSampleData()) {
  await disconnectDb();
  stop("Sample data pehle se hai. Dobara dalne ke liye: npm run seed -- --reset");
}
await addSampleData(password, { local: isLocal });
console.log("Sample data dal gaya: /o/saylani/p/PA-001 aur /o/tankers/p/KHI-014");
await disconnectDb();
