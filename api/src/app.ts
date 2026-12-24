import express from "express";
import { ApiError, errorHandler } from "./lib/errors";
import { authRouter } from "./modules/auth";
import { photosRouter } from "./modules/photos";
import { publicRouter } from "./modules/public";
import { manageRouter, techRouter } from "./modules/staff";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.get("/health", (_req, res) => void res.json({ ok: true }));

  const v1 = express.Router();
  v1.use(express.json({ limit: "32kb" }));
  v1.use("/public", publicRouter);
  v1.use("/photos", photosRouter);
  v1.use("/auth", authRouter);
  v1.use("/manage", manageRouter);
  v1.use("/tech", techRouter);
  app.use("/api/v1", v1);

  app.use(() => {
    throw new ApiError(404, "not_found", "There is nothing here.");
  });
  app.use(errorHandler);
  return app;
}
