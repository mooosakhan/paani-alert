import type { Request } from "express";
import { rateLimit } from "express-rate-limit";
import { clientIp } from "./ip";

export function limit(minutes: number, max: number, key: (req: Request) => string = clientIp) {
  return rateLimit({
    windowMs: minutes * 60_000,
    limit: () => (process.env.RATE_LIMIT === "off" ? 1_000_000 : max),
    keyGenerator: key,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, res) =>
      void res.status(429).json({ error: { code: "too_many", message: "Too many tries. Please wait a few minutes." } }),
  });
}
