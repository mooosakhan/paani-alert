import { createApp } from "./app";
import { config } from "./config";
import { connectDb, disconnectDb } from "./lib/db";
import { removeAbandonedPhotos } from "./modules/photos";
import { sendReminders } from "./modules/report-service";
import { forgetOldPhones } from "./modules/requests";

await connectDb();
const server = createApp().listen(config.PORT, () => console.log(`API ready on http://localhost:${config.PORT}`));

const every = (minutes: number, name: string, job: () => Promise<unknown>) =>
  setInterval(() => job().catch((error) => console.error(`${name} failed`, error)), minutes * 60_000);
const timers = [
  every(60, "photo cleanup", removeAbandonedPhotos),
  every(60, "phone cleanup", forgetOldPhones),
  every(5, "reminders", sendReminders),
];

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    timers.forEach(clearInterval);
    server.close(() => disconnectDb().finally(() => process.exit(0)));
    server.closeIdleConnections();
  });
}
