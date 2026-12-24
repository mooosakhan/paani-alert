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
const savedKey = (org: string) => `paani:reports:${org}`;

export const savedRaw = (org: string) => read(savedKey(org)) ?? "[]";
export function parseSaved(raw: string): string[] {
  try {
    const list: unknown = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((t): t is string => typeof t === "string") : [];
  } catch {
    return [];
  }
}
export function saveReport(org: string, token: string) {
  const rest = parseSaved(savedRaw(org)).filter((t) => t !== token);
  write(savedKey(org), JSON.stringify([token, ...rest].slice(0, MAX_SAVED)));
}
// Doosra tab nayi report save kare to list khud taza ho
export function onSavedChange(done: () => void) {
  window.addEventListener("storage", done);
  return () => window.removeEventListener("storage", done);
}

// ---------- API ----------

export class SendError extends Error {
  constructor(message: string, readonly code: string) {
    super(message);
  }
}

export async function post<T>(path: string, body: object | FormData): Promise<T> {
  const isForm = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`/api/v1/public${path}`, {
      method: "POST",
      headers: isForm ? undefined : { "Content-Type": "application/json" },
      body: isForm ? body : JSON.stringify({ ...body, deviceId: deviceId() }),
      signal: AbortSignal.timeout(45_000),
    });
  } catch {
    throw new SendError("No connection. Nothing is lost, so try again.", "offline");
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new SendError(data?.error?.message ?? "We could not send this. Please try again.", data?.error?.code ?? "server");
  }
  return data;
}

export async function fetchTrack(token: string): Promise<Track | null> {
  const response = await fetch(`/api/v1/public/track/${encodeURIComponent(token)}`, { cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`track ${response.status}`);
  return response.json();
}
