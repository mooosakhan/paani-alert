import { NextResponse, type NextRequest } from "next/server";
import { apiConfig } from "@/lib/api-config";

// Sab kuch aik hi address par: har organization /o/<slug> ke neeche, aur API /api/v1 ke neeche.
// Yahan sirf /api/v1 ki requests API server tak jati hain. Browser ko apna hi domain dikhta hai, is liye login cookie isi domain ki rehti hai.
export function proxy(request: NextRequest) {
  const { url, secret } = apiConfig();
  const headers = new Headers(request.headers);
  // Browser khud yeh headers bheje to un par bharosa nahi: hamesha apne likho.
  headers.delete("x-proxy-secret");
  headers.delete("x-client-ip");
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim();
  if (secret) headers.set("x-proxy-secret", secret);
  if (ip) headers.set("x-client-ip", ip);
  return NextResponse.rewrite(new URL(request.nextUrl.pathname + request.nextUrl.search, url), { request: { headers } });
}

export const config = { matcher: ["/api/v1/:path*"] };
