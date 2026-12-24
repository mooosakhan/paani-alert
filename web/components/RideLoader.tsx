"use client";

import dynamic from "next/dynamic";
import { FullLoader } from "./Loader";

// three.js bari file hai: sirf ride ke safhe par aati hai
export const RideLoader = dynamic(() => import("./RideView"), { ssr: false, loading: () => <FullLoader text="Getting the ride ready..." /> });
