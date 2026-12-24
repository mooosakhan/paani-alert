"use client";

import type { PinStatus } from "@paani/shared";
import dynamic from "next/dynamic";

const Loading = () => <p role="status" className="flex h-full items-center justify-center text-muted">Loading the map...</p>;
// maplibre bhari hai aur sirf browser mein chalti hai: jis safhe par map ho wahin load ho
export const PinMap = dynamic(() => import("./PinMapView"), { ssr: false, loading: Loading });

// Report ki apni photo na ho to
export const PIN_PHOTO: Record<PinStatus, string> = { running: "/images/tap-fixed.jpg", repair: "/images/tap-leaking.jpg", broken: "/images/tap-leaking.jpg" };
