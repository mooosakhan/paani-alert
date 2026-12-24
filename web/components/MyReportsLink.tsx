"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { onSavedChange, parseSaved, savedRaw } from "@/lib/client";
import { myReportsPath } from "./links";

// Sirf us phone par dikhta hai jis se pehle report ja chuki ho.
export function MyReportsLink({ org, base }: { org: string; base: string }) {
  const raw = useSyncExternalStore(onSavedChange, () => savedRaw(org), () => "[]");
  if (parseSaved(raw).length === 0) return null;
  return (
    <Link href={myReportsPath(base)} className="flex h-11 items-center justify-center text-base font-semibold text-primary">
      My reports
    </Link>
  );
}
