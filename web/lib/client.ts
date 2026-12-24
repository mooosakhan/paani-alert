import type { Track } from "@paani/shared";

// Browser wala hissa: is phone ki pehchan, is phone ki reports, aur API ko bhejna.

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // private mode
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Save na ho to bhi report chali jaye. Link WhatsApp par save ho sakta hai.
  }
};

let memoryId: string | null = null;

// crypto.randomUUID sirf https par hota hai. getRandomValues har jagah.
function newId() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

// Naam ya number nahi, sirf aik random id, taake aik phone aik dafa gina jaye.
export function deviceId() {
  memoryId ??= read("paani:device");
  if (!memoryId) {
    memoryId = newId();
    write("paani:device", memoryId);
  }
  return memoryId;
}

// ---------- My reports ----------

const MAX_SAVED = 30;
type Saved = "reports" | "requests"; // requests: naye plant ya tanker ki darkhwast
const savedKey = (org: string, what: Saved) => `paani:${what}:${org}`;

export const savedRaw = (org: string, what: Saved = "reports") => read(savedKey(org, what)) ?? "[]";
export function parseSaved(raw: string): string[] {
  try {
    const list: unknown = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((t): t is string => typeof t === "string") : [];
  } catch {
    return [];
  }
}
export function saveReport(org: string, token: string, what: Saved = "reports") {
  const rest = parseSaved(savedRaw(org, what)).filter((t) => t !== token);
  write(savedKey(org, what), JSON.stringify([token, ...rest].slice(0, MAX_SAVED)));
}
// Doosra tab nayi report save kare to list khud taza ho
export function onSavedChange(done: () => void) {
  window.addEventListener("storage", done);
  return () => window.removeEventListener("storage", done);
}

// ---------- API ----------

export class SendError extends Error {
  constructor(message: string, readonly code: string, readonly extra?: Record<string, unknown>) {
    super(message);
  }
}

// Har request yahin se. 204 par undefined.
export async function send<T>(url: string, method: string, body?: object | FormData, headers: Record<string, string> = {}): Promise<T> {
  const isForm = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`/api/v1${url}`, {
      method,
      headers: { ...headers, ...(body && !isForm && { "Content-Type": "application/json" }) },
      body: isForm ? body : body && JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(45_000),
    });
  } catch {
    throw new SendError("No connection. Nothing is lost, so try again.", "offline");
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new SendError(data?.error?.message ?? "We could not send this. Please try again.", data?.error?.code ?? "server", data?.error);
  }
  return data;
}

export const post = <T>(path: string, body: object | FormData) =>
  send<T>(`/public${path}`, "POST", body instanceof FormData ? body : { ...body, deviceId: deviceId() });

export const getPublic = <T>(path: string) => send<T>(`/public${path}`, "GET");

export async function fetchTrack(token: string): Promise<Track | null> {
  const response = await fetch(`/api/v1/public/track/${encodeURIComponent(token)}`, { cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`track ${response.status}`);
  return response.json();
}
