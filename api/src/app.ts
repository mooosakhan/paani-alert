import express from "express";
import { ApiError, errorHandler } from "./lib/errors";
import { authRouter } from "./modules/auth";
import { photosRouter } from "./modules/photos";
import { publicRouter } from "./modules/public";
import { accountRouter } from "./modules/account";
import { manageRouter } from "./modules/manage";
import { orgRouter } from "./modules/org";
import { platformRouter } from "./modules/platform";
import { publicRequestsRouter } from "./modules/requests";
import { techRouter } from "./modules/tech";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.get("/health", (_req, res) => void res.json({ ok: true }));

  const v1 = express.Router();
  v1.use("/manage", express.json({ limit: "256kb" })); // CSV se bohat se points aik sath
  v1.use(express.json({ limit: "32kb" }));
  v1.use("/public", publicRouter);
  v1.use("/public", publicRequestsRouter);
  v1.use("/photos", photosRouter);
  v1.use("/auth", authRouter);
  v1.use("/auth", accountRouter);
  v1.use("/manage", manageRouter);
  v1.use("/tech", techRouter);
  v1.use("/org", orgRouter);
  v1.use("/platform", platformRouter);
  app.use("/api/v1", v1);

  app.use(() => {
    throw new ApiError(404, "not_found", "There is nothing here.");
  });
  app.use(errorHandler);
  return app;
}
