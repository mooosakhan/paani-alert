import { createApp } from "./app";
import { config } from "./config";
import { connectDb, disconnectDb } from "./lib/db";
import { removeAbandonedPhotos } from "./modules/photos";

await connectDb();
const server = createApp().listen(config.PORT, () => console.log(`API ready on http://localhost:${config.PORT}`));

const cleanup = setInterval(() => removeAbandonedPhotos().catch((error) => console.error("photo cleanup failed", error)), 3_600_000);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    clearInterval(cleanup);
    server.close(() => disconnectDb().finally(() => process.exit(0)));
    server.closeIdleConnections();
  });
}
