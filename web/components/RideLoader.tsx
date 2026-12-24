"use client";

import dynamic from "next/dynamic";
import { LoadingScreen } from "./ui";

// three.js bari file hai: sirf ride ke safhe par aati hai
export const RideLoader = dynamic(() => import("./RideView"), { ssr: false, loading: () => <LoadingScreen /> });
