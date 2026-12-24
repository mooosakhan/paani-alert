"use client";

import type { PinStatus } from "@paani/shared";
import dynamic from "next/dynamic";
import { DropLoader } from "./Loader";

const Loading = () => <div className="flex h-full items-center justify-center bg-tint px-8"><DropLoader text="Loading the map..." /></div>;
// maplibre bhari hai aur sirf browser mein chalti hai: jis safhe par map ho wahin load ho
export const PinMap = dynamic(() => import("./PinMapView"), { ssr: false, loading: Loading });

// Report ki apni photo na ho to
export const PIN_PHOTO: Record<PinStatus, string> = { running: "/images/tap-fixed.jpg", repair: "/images/tap-leaking.jpg", broken: "/images/tap-leaking.jpg" };
