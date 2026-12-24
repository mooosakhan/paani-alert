import { NextResponse, type NextRequest } from "next/server";
import { apiConfig } from "@/lib/api-config";

// Address se organization:
//   saylani.musakhan.tech/p/PA-001   -> andar /o/saylani.musakhan.tech/p/PA-001 (address bar nahi badalta)
//   saylani.musakhan.tech/ aur /login     -> isi organization ka safha
//   <platform>.vercel.app/o/tankers/p/KHI-014 -> jaisa hai waisa
// Yahan API se kuch nahi poocha jata: domain ka naam aage jata hai aur page khud organization dhoondta hai.
// Is liye API so rahi ho to bhi scan par foran "Loading..." dikhta hai.
// Address sirf public page chunta hai, ijazat nahi deta. Staff ki organization login token se aati hai.

const PUBLIC_PAGE = /^\/(p|t|r)\/[^/]+$|^\/(my-reports|ask|map|ride|login|join)?$/;

function isPlatform(host: string) {
  return (
    host === "localhost" ||
    host === process.env.PLATFORM_HOST ||
    host.endsWith(".vercel.app") ||
    /^[\d.]+$|^\[/.test(host) // IP: ghar ke WiFi par phone se test
  );
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/api/v1/")) return toApi(request);

  const host = (request.headers.get("host") ?? "").toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  const inside = pathname.match(/^\/o\/([^/]+)/)?.[1];
  const hidden = () => NextResponse.rewrite(new URL("/not-found", request.url));

  if (isPlatform(host)) return inside?.includes(".") ? hidden() : NextResponse.next();
  // Ek organization ke address par doosri ka page na khule
  if (inside || /^\/(platform|find)(\/|$)/.test(pathname)) return hidden();
  if (PUBLIC_PAGE.test(pathname)) return NextResponse.rewrite(new URL(`/o/${host}${pathname === "/" ? "" : pathname}${search}`, request.url));
  return NextResponse.next();
}

// Browser ko apna hi domain dikhta hai, is liye login cookie isi domain ki rehti hai.
function toApi(request: NextRequest) {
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

export const config = { matcher: ["/((?!_next/|images/|maplibre/|favicon.ico).*)"] };
