import type { Kind } from "./problems";

// Feature kis kism ki cheez par lagta hai. "core" (report aur tracking) hamesha on hai, is liye list mein nahi.
export const FEATURES = {
  qr: ["water_point", "truck"],
  photoAi: ["water_point", "truck"],
  unsafeWarning: ["water_point", "truck"],
  requests: ["water_point", "truck"],
  techSignup: ["water_point", "truck"],
  publicMap: ["water_point"],
  ride: ["water_point"],
} as const satisfies Record<string, readonly Kind[]>;

export type Feature = keyof typeof FEATURES;
export const FEATURE_KEYS = Object.keys(FEATURES) as Feature[];

type OrgFeatures = { kinds: readonly string[]; allowedFeatures: readonly string[]; features: readonly string[] };

// Teen shartein: platform ne ijazat di, owner ne on kiya, aur organization ke paas us kism ki cheez hai.
export function hasFeature(org: OrgFeatures, feature: Feature, kind?: Kind) {
  const applies: readonly string[] = FEATURES[feature];
  return (
    org.allowedFeatures.includes(feature) &&
    org.features.includes(feature) &&
    (kind ? applies.includes(kind) && org.kinds.includes(kind) : org.kinds.some((k) => applies.includes(k)))
  );
}

export const onFeatures = (org: OrgFeatures) => FEATURE_KEYS.filter((f) => hasFeature(org, f));
export const possibleFeatures = (kinds: readonly string[]) => FEATURE_KEYS.filter((f) => FEATURES[f].some((k) => kinds.includes(k)));

export const FEATURE_TEXT: Record<Feature, [title: string, text: string]> = {
  qr: ["QR plates", "Scan the plate and the report knows the place or the truck."],
  photoAi: ["Photo suggestion", "AI suggests the problem. People can always change it."],
  unsafeWarning: ["Do not drink warning", "Shown on every scan while a dirty water report is open."],
  requests: ["Requests", "People ask for a new water point or a tanker, and follow the answer."],
  techSignup: ["Technician sign up", "New staff can join, and a manager approves them."],
  publicMap: ["Public map", "Shows every water point and its status."],
  ride: ["3D ride", "A ride through the city for the website."],
};
