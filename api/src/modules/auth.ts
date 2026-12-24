import { hash, verify } from "@node-rs/argon2";
import { parseCookie, stringifySetCookie } from "cookie";
import { Router, type Request, type RequestHandler, type Response } from "express";
import { jwtVerify, SignJWT } from "jose";
import { MIN_PASSWORD, onFeatures, type Me } from "@paani/shared";
import type { Types } from "mongoose";
import { z } from "zod";
import { config } from "../config";
import { randomToken, sha256 } from "../lib/crypto";
import { ApiError } from "../lib/errors";
import { clientIp } from "../lib/ip";
import { limit } from "../lib/rate-limit";
import { Membership, Organization, Session, User, type MembershipDoc, type OrgDoc, type Role, type UserDoc } from "../models";

const ACCESS_MINUTES = 15;
const REFRESH_DAYS = 30;
const GRACE_MS = 30_000; // do tab aik sath refresh karein to doosra logout na ho
const DAY = 86_400_000;
const key = new TextEncoder().encode(config.JWT_SECRET);

export const hashPassword = (password: string) => hash(password); // library ka default argon2id hai
// Email na mile to bhi itna hi waqt lage, taake andaza na ho ke email maujood hai ya nahi.
const dummyHash = hashPassword(randomToken());

type Auth = {
  user: UserDoc;
  sessionId: string;
  membership: MembershipDoc | null;
  org: OrgDoc | null;
};
declare global {
  namespace Express {
    interface Request {
      auth?: Auth;
    }
  }
}

// ---------- Tokens ----------

const signAccess = (sessionId: string) =>
  new SignJWT({ sid: sessionId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_MINUTES}m`)
    .sign(key);

// App apna token khud mehfooz rakhti hai. Browser ko sirf httpOnly cookie milti hai.
const isApp = (req: Request) => req.get("x-client") === "app";

const cookieBase = { httpOnly: true, secure: config.isProd, sameSite: "lax" as const };
const setCookies = (res: Response, access: string, refresh?: string) => {
  res.append("Set-Cookie", stringifySetCookie({ ...cookieBase, name: "pa_access", value: access, path: "/", maxAge: ACCESS_MINUTES * 60 }));
  if (refresh) {
    res.append("Set-Cookie", stringifySetCookie({ ...cookieBase, name: "pa_refresh", value: refresh, path: "/api/v1/auth", maxAge: REFRESH_DAYS * 86_400 }));
  }
};
const clearCookies = (res: Response) => {
  res.append("Set-Cookie", stringifySetCookie({ ...cookieBase, name: "pa_access", value: "", path: "/", maxAge: 0 }));
  res.append("Set-Cookie", stringifySetCookie({ ...cookieBase, name: "pa_refresh", value: "", path: "/api/v1/auth", maxAge: 0 }));
};

function sendTokens(req: Request, res: Response, access: string, refresh?: string, body: object = {}) {
  if (isApp(req)) return void res.json({ ...body, accessToken: access, ...(refresh && { refreshToken: refresh }) });
  setCookies(res, access, refresh);
  res.json(body);
}

// Doosri website cookie wali request to bhej sakti hai, magar yeh header nahi laga sakti.
function requireOwnPage(req: Request) {
  if (!["GET", "HEAD"].includes(req.method) && !req.get("x-paani")) {
    throw new ApiError(403, "forbidden", "This request did not come from our page.");
  }
}

// ---------- Middleware ----------

const signedOut = () => new ApiError(401, "signed_out", "Please sign in again.");

async function loadAuth(sessionId: string): Promise<Auth> {
  const session = await Session.findById(sessionId);
  if (!session || session.expiresAt.getTime() < Date.now()) throw signedOut();
  const user = await User.findById(session.userId);
  if (!user) throw signedOut();
  if (!session.membershipId) {
    if (!user.isPlatformOwner) throw signedOut();
    return { user, sessionId, membership: null, org: null };
  }
  // Session se membership milti hai, aur orgId hamesha isi se aata hai. Request ki body ya header se kabhi nahi.
  const membership = await Membership.findOne({ _id: session.membershipId, userId: user._id }).setOptions({
    skipTenant: true,
  });
  const org = membership && (await Organization.findById(membership.orgId));
  if (!membership || !org) throw signedOut();
  return { user, sessionId, membership, org };
}

export const authenticate: RequestHandler = async (req, _res, next) => {
  const bearer = req.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  const token = bearer ?? parseCookie(req.get("cookie") ?? "").pa_access;
  if (!token) throw signedOut();
  if (!bearer) requireOwnPage(req);
  let sid: unknown;
  try {
    sid = (await jwtVerify(token, key, { algorithms: ["HS256"] })).payload.sid;
  } catch {
    throw signedOut();
  }
  req.auth = await loadAuth(String(sid));
  next();
};

export type Staff = { org: OrgDoc; membership: MembershipDoc; user: UserDoc; orgId: Types.ObjectId };

export const requireRole = (...roles: Role[]): RequestHandler[] => [
  authenticate,
  (req, _res, next) => {
    const { membership, org } = req.auth!;
    if (!membership || !org || !roles.includes(membership.role)) {
      throw new ApiError(403, "forbidden", "You do not have access to this.");
    }
    if (org.status === "suspended") throw new ApiError(403, "org_suspended", "This organization is paused.");
    if (membership.status !== "active") {
      throw new ApiError(403, `member_${membership.status}`, "Your manager has not given you access.");
    }
    next();
  },
];

export const requirePlatformOwner: RequestHandler[] = [
  authenticate,
  (req, _res, next) => {
    if (req.auth!.membership || !req.auth!.user.isPlatformOwner) {
      throw new ApiError(403, "forbidden", "You do not have access to this.");
    }
    next();
  },
];

// requireRole ke baad hi chalao
export function staff(req: Request): Staff {
  const { user, membership, org } = req.auth!;
  return { user, membership: membership!, org: org!, orgId: org!._id };
}

// ---------- Routes ----------

const describe = ({ user, membership, org }: Omit<Auth, "sessionId">): Me => ({
  user: { name: user.fullName, email: user.email },
  role: membership ? membership.role : "platform_owner",
  status: membership ? membership.status : "active",
  areaKeys: membership ? [...membership.areaKeys] : [],
  isAvailable: membership?.isAvailable ?? false,
  org: org && {
    slug: org.slug, name: org.name, brandColor: org.brandColor, kinds: [...org.kinds], domain: org.domains[0] ?? null, status: org.status,
    features: onFeatures(org), areas: org.areas.map((a) => ({ key: a.key, name: a.name })),
  },
});

// Pehchan sabit hone ke baad hi chalao: password, invite ya email code.
export async function startSession(req: Request, res: Response, who: Omit<Auth, "sessionId">) {
  const refresh = randomToken(32);
  const session = await Session.create({
    userId: who.user._id,
    membershipId: who.membership?._id ?? null,
    refreshHash: sha256(refresh),
    expiresAt: new Date(Date.now() + REFRESH_DAYS * DAY),
  });
  sendTokens(req, res, await signAccess(session.id), refresh, describe(who));
}

export const emailField = z.email("Enter your email address.").max(200).transform((v) => v.toLowerCase());
export const newPassword = z
  .string("Choose a password.")
  .min(MIN_PASSWORD, `Use at least ${MIN_PASSWORD} characters for the password.`)
  .max(200, "The password is too long.");
export const passwordMatches = async (userId: Types.ObjectId | null, password: string) => {
  const user = userId && (await User.findById(userId).select("+passwordHash"));
  return (await verify(user?.passwordHash ?? (await dummyHash), password)) && !!user;
};

const loginBody = z.object({
  email: emailField,
  password: z.string("Enter your password.").min(1, "Enter your password.").max(200),
  orgSlug: z.string().max(253).optional(), // slug ya domain
});

export const authRouter = Router();

authRouter.post(
  "/login",
  limit(15, 60),
  limit(15, 10, (req) => `${clientIp(req)}|${String(req.body?.email).toLowerCase()}`),
  async (req, res) => {
    const { email, password, orgSlug } = loginBody.parse(req.body);
    const wrong = new ApiError(401, "wrong_login", "The email or password is not right.");

    const user = await User.findOne({ email }).select("+passwordHash");
    const ok = await verify(user?.passwordHash ?? (await dummyHash), password);
    if (!user || !ok) throw wrong;

    let membership: MembershipDoc | null = null;
    let org: OrgDoc | null = null;
    if (orgSlug || !user.isPlatformOwner) {
      const mine = await Membership.find({ userId: user._id, status: { $in: ["active", "pending"] } }).setOptions({
        skipTenant: true,
      });
      const orgs = await Organization.find({ _id: { $in: mine.map((m) => m.orgId) } });
      const choices = orgSlug ? orgs.filter((o) => o.slug === orgSlug || o.domains.includes(orgSlug)) : orgs;
      if (choices.length === 0) throw wrong; // is organization ka banda nahi: password sahi hone ka pata na chale
      if (choices.length > 1) {
        throw new ApiError(409, "choose_org", "Choose an organization.", {
          orgs: choices.map((o) => ({ slug: o.slug, name: o.name })),
        });
      }
      org = choices[0];
      membership = mine.find((m) => m.orgId.equals(org!._id))!;
      if (org.status === "suspended") throw new ApiError(403, "org_suspended", "This organization is paused.");
    }

    await startSession(req, res, { user, membership, org });
  },
);

authRouter.post("/refresh", limit(15, 120), async (req, res) => {
  const fromBody = isApp(req) ? z.object({ refreshToken: z.string().max(200) }).parse(req.body).refreshToken : undefined;
  const token = fromBody ?? parseCookie(req.get("cookie") ?? "").pa_refresh;
  if (!token) throw signedOut();
  if (!fromBody) requireOwnPage(req);

  const old = sha256(token);
  const next = randomToken(32);
  const now = new Date();
  const session = await Session.findOneAndUpdate(
    { refreshHash: old, expiresAt: { $gt: now } },
    { refreshHash: sha256(next), previousHash: old, rotatedAt: now, expiresAt: new Date(now.getTime() + REFRESH_DAYS * DAY) },
  );
  if (session) return sendTokens(req, res, await signAccess(session.id), next);

  const reused = await Session.findOne({ previousHash: old });
  if (reused && now.getTime() - reused.rotatedAt.getTime() < GRACE_MS) {
    return sendTokens(req, res, await signAccess(reused.id));
  }
  // Purana token dobara aaya: shayad chori hua hai. Dono ko bahar karo.
  if (reused) await reused.deleteOne();
  if (!isApp(req)) clearCookies(res);
  throw signedOut();
});

authRouter.post("/logout", async (req, res) => {
  const token = isApp(req) ? String(req.body?.refreshToken ?? "") : parseCookie(req.get("cookie") ?? "").pa_refresh;
  if (!isApp(req)) requireOwnPage(req);
  if (token) await Session.deleteOne({ refreshHash: sha256(token) });
  clearCookies(res);
  res.status(204).end();
});

authRouter.get("/me", authenticate, (req, res) => void res.json(describe(req.auth!)));
