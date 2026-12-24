"use client";

import { hasFeature, type Kind, type PublicOrg } from "@paani/shared";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { onSavedChange, parseSaved, savedRaw } from "@/lib/client";
import { myReportsPath } from "./links";
import { textLink } from "./ui";

// Sirf us phone par dikhta hai jis se pehle report ja chuki ho.
export function MyReportsLink({ org, base }: { org: string; base: string }) {
  const raw = useSyncExternalStore(onSavedChange, () => savedRaw(org), () => "[]");
  if (parseSaved(raw).length === 0) return null;
  return (
    <Link href={myReportsPath(base)} className={textLink}>
      My reports
    </Link>
  );
}

// Report wale safhe ke neeche: organization ne jo on kiya ho sirf wohi
export function MoreLinks({ org, base, kind }: { org: PublicOrg; base: string; kind: Kind }) {
  const on = { ...org, allowedFeatures: org.features };
  return (
    <div className="flex flex-wrap justify-center">
      {hasFeature(on, "publicMap", kind) && <Link href={`${base}/map`} className={textLink}>Open the map</Link>}
      {hasFeature(on, "requests", kind) && <Link href={`${base}/ask`} className={textLink}>{kind === "truck" ? "Ask for a tanker" : `Ask for a new ${on.offer.short}`}</Link>}
      <MyReportsLink org={org.slug} base={base} />
    </div>
  );
}
