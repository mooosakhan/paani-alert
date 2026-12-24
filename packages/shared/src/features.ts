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
