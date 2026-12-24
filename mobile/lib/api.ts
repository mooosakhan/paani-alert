import { WEB_URL } from "./config";
import { formPart } from "./photo-file";
import { secure } from "./store";

export class ApiError extends Error {
  constructor(message: string, readonly code: string, readonly status = 0) {
    super(message);
  }
}
// Dobara koshish karne layak: internet nahi, ya server ki apni kharabi
export const canRetry = (e: unknown) => !(e instanceof ApiError) || e.status === 0 || e.status >= 500 || e.status === 429;

export const fullUrl = (path: string) => (path.startsWith("/") ? WEB_URL + path : path);

let access: string | null = null;
// Har sign out par barhta hai: us se pehle ki koi request der se aaye to purana banda wapas login na ho
let era = 0;
export const loginEra = () => era;
let refreshing: Promise<boolean> | null = null;
let signedOut: () => void = () => {};
export const onSignedOut = (run: () => void) => void (signedOut = run);

export async function keepTokens(t: { accessToken: string; refreshToken?: string }) {
  access = t.accessToken;
  if (t.refreshToken) await secure.set("refresh", t.refreshToken);
}
export async function dropTokens() {
  era++;
  access = null;
  await secure.remove("refresh");
}

async function raw<T>(method: string, path: string, body?: object | FormData): Promise<T> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 45_000);
  const isForm = body instanceof FormData;
  let response: Response;
  let data: { error?: { message: string; code: string } } | null = null;
  try {
    for (let turn = 1; ; turn++) {
      response = await fetch(`${WEB_URL}/api/v1${path}`, {
        method,
        headers: { "x-client": "app", ...(access && { Authorization: `Bearer ${access}` }), ...(body && !isForm && { "Content-Type": "application/json" }) },
        body: isForm ? body : body && JSON.stringify(body),
        signal: stop.signal,
      });
      if (response.status !== 204) data = await response.json().catch(() => null);
      // 5xx aur JSON nahi: jawab API ka nahi, yani API abhi restart ho rahi hai aur request us tak pahunchi hi nahi
      if (response.status < 500 || data || turn === 4) break;
      await new Promise((done) => setTimeout(done, 1500));
    }
  } catch {
    throw new ApiError("No connection. Nothing is lost, so try again.", "offline");
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok || (response.status !== 204 && !data)) {
    throw new ApiError(data?.error?.message ?? "Something went wrong on our side. Please try again.", data?.error?.code ?? "server", response.status);
  }
  return data as T;
}

// true: naya token mil gaya. Aik waqt mein aik hi refresh, warna do requests aik doosre ko bahar kar dengi.
const refresh = () =>
  (refreshing ??= (async () => {
    const at = era;
    const token = await secure.get("refresh");
    if (!token) return false;
    try {
      const fresh = await raw<{ accessToken: string; refreshToken?: string }>("POST", "/auth/refresh", { refreshToken: token });
      if (era !== at) return false;
      await keepTokens(fresh);
      return true;
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return false;
      throw e; // internet nahi: yeh logout nahi hai
    }
  })().finally(() => (refreshing = null)));

export async function api<T>(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, body?: object | FormData): Promise<T> {
  const open = path.startsWith("/public") || (path.startsWith("/auth") && path !== "/auth/me");
  const at = era;
  if (!open && !access && !(await refresh())) return leave(at);
  try {
    return await raw<T>(method, path, body);
  } catch (e) {
    if (open || !(e instanceof ApiError) || e.status !== 401) throw e;
    if (!(await refresh())) return leave(at);
    return raw<T>(method, path, body);
  }
}
function leave(at: number): never {
  if (era === at) signedOut();
  throw new ApiError("Please sign in again.", "signed_out", 401);
}

export async function uploadPhoto(uri: string) {
  const form = new FormData();
  form.append("photo", await formPart(uri), "photo.jpg");
  return (await api<{ id: string }>("POST", "/tech/photos", form)).id;
}

export async function signOutServer(first: () => Promise<void>) {
  const at = era;
  const before = await secure.get("refresh");
  await first();
  const token = era === at ? await secure.get("refresh") : before; // "first" ne token badla ho sakta hai
  if (token) await raw("POST", "/auth/logout", { refreshToken: token }).catch(() => {}); // internet na ho to bhi is phone se bahar
}
export const hasSession = async () => !!(await secure.get("refresh"));
