// Sirf server par (proxy.ts aur server components). Browser hamesha apne hi domain ka /api/v1 chalata hai.
const isDev = process.env.NODE_ENV === "development";

export function apiConfig() {
  const url = (process.env.API_URL || "http://127.0.0.1:4000").replace(/\/+$/, "");
  const secret = process.env.PROXY_SECRET || (isDev ? "dev-only-proxy-secret" : "");
  return { url, secret };
}
