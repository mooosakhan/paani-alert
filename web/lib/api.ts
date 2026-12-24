import { cache } from "react";
import type { AssetPage, PublicMap, PublicOrg, PublicRequest, Track } from "@paani/shared";
import { apiConfig } from "./api-config";

// Server components ke liye. null: aisi koi cheez nahi. Error: hamari taraf ki kharabi.
// Muft server so jaye to jagne mein ek minute lagta hai. Tab tak "Loading..." dikhta hai, error nahi.
async function get<T>(path: string): Promise<T | null> {
  const response = await fetch(`${apiConfig().url}/api/v1/public${path}`, { cache: "no-store", signal: AbortSignal.timeout(75_000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`API ${response.status} ${path}`);
  return response.json();
}

const e = encodeURIComponent;
// org: slug, ya organization ka apna domain. cache: title aur page dono ke liye ek hi request.
export const getOrg = cache((org: string) => get<PublicOrg>(`/orgs/${e(org)}`));
export const getAssetPage = (org: string, code: string) => get<AssetPage>(`/orgs/${e(org)}/assets/${e(code)}`);
export const getOrgs = () => get<{ orgs: PublicOrg[] }>("/orgs");
export const getMap = (org: string) => get<PublicMap>(`/orgs/${e(org)}/map`);
export const getRequest = (token: string) => get<PublicRequest>(`/requests/${e(token)}`);
export const getTrack = (token: string) => get<Track>(`/track/${e(token)}`);
