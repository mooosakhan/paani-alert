import { api } from "./api";
import { drop, load, save } from "./cache";
import { WEB_URL } from "./config";

// Is phone se bheji (ya follow ki) reports aur requests. Login ki zaroorat nahi.
export type Saved = { kind: "t" | "r"; token: string; slug: string };
export const loadSaved = async () => (await load<Saved[]>("saved")) ?? [];
export async function remember(item: Saved) {
  const rest = (await loadSaved()).filter((s) => s.token !== item.token);
  await save("saved", [item, ...rest].slice(0, 50));
}

export const forgetSaved = () => drop("saved");

const PATH = /^\/o\/([a-z0-9-]+)(?:\/([a-z-]+)(?:\/([\w.-]+))?)?\/?$/i;
const split = (url: string) => {
  const m = url.match(/^https?:\/\/([^/?#]+)([^?#]*)/i);
  return m && { host: m[1].toLowerCase(), path: m[2] };
};

// Hamari website ka address: /o/saylani/t/abc... ya /o/saylani/p/PA-001
export function readPath(url: string) {
  const m = split(url)?.path.match(PATH);
  return m ? { slug: m[1], page: m[2] ?? "", id: m[3] ?? "" } : null;
}

// Scan kiya hua code. Sirf hamari website, ya kisi organization ka apna address (saylani.musakhan.tech/p/PA-001), khulta hai.
export async function readPlate(text: string): Promise<string | null> {
  const at = split(text.trim());
  if (!at) return null;
  let path = at.path;
  if (at.host !== split(WEB_URL)!.host) {
    const { slug } = await api<{ slug: string }>("GET", `/public/orgs/${encodeURIComponent(at.host.replace(/:\d+$/, ""))}`);
    path = `/o/${slug}${at.path}`;
  }
  const to = path.match(PATH);
  return to && ["p", "t", "r"].includes(to[2]) && to[3] ? path : null;
}
