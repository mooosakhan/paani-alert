import type { Request } from "express";
import { ipKeyGenerator } from "express-rate-limit";
import { config } from "../config";
import { safeEqual } from "./crypto";

// Hamari website har request ke sath secret bhejti hai. Sirf tab us ke bataye hue IP par bharosa karo,
// warna koi bhi jhoota IP likh kar rate limit se nikal jaye.
export function fromOurWeb(req: Request) {
  const sent = req.get("x-proxy-secret");
  return !!sent && safeEqual(sent, config.PROXY_SECRET);
}

export function clientIp(req: Request) {
  const told = fromOurWeb(req) ? req.get("x-client-ip") : undefined;
  return ipKeyGenerator(told || req.ip || "unknown");
}
