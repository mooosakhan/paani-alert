"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";

// [naam, x %, y % (pin ka upar), laal?, haalat]. Tasveer ke pins ki jagah images/pins.json se.
const PINS: [string, number, number, boolean, string][] = [
  ["Orangi", 23.24, 31.43, true, "No water. 18 hours late"],
  ["Nazimabad", 34, 35.38, false, "Running. All four taps work"],
  ["Baldia", 15.69, 40.95, false, "Running. All four taps work"],
  ["Lyari 1", 21.91, 48.98, false, "Running. Fixed yesterday"],
  ["Lyari 2", 28.05, 44.97, false, "Running. All four taps work"],
  ["Gulshan", 49.98, 28.87, false, "Running. All four taps work"],
  ["Korangi 1", 57.44, 50.7, false, "Running. Fixed in 52 hours"],
  ["Korangi 2", 63.73, 43.57, false, "Running. All four taps work"],
  ["Landhi", 77.88, 44.73, false, "Running. All four taps work"],
  ["Malir", 64.37, 27.72, true, "Leaking tap. 9 hours left"],
];

export function CityMap() {
  const [at, setAt] = useState(0);
  const [name, x, y, red, text] = PINS[at];
  return (
    <div className="relative left-1/2 w-[150%] max-w-[1620px] -translate-x-1/2 md:w-[103%]">
      <Image src="/images/city-3d.webp" alt="3D model of a coastal city with ten drop-shaped pins, two of them red" width={2000} height={1250} sizes="(min-width: 768px) 100vw, 150vw" className="h-auto w-full" />
      {PINS.map(([n, px, py, help, t], i) => (
        <button key={n} type="button" aria-label={`${n}. ${t}`} aria-pressed={at === i} onClick={() => setAt(i)} style={{ left: `${px}%`, top: `${py}%` }}
          className="absolute h-[8.4%] w-[5.4%] -translate-x-1/2 cursor-pointer rounded-full">
          {help && <span aria-hidden="true" className="ring-out absolute top-0 left-1/2 -ml-[25%] block aspect-square w-1/2 rounded-full border-3 border-broken" />}
        </button>
      ))}
      <div aria-live="polite" style={{ "--x": `${x}%`, "--near": `clamp(36%, ${x}%, 64%)`, top: `${y - 1.5}%` } as CSSProperties} className="pointer-events-none absolute w-max -translate-x-1/2 -translate-y-full rounded-[20px] bg-night px-[18px] pt-3 pb-3.5 shadow-[0_18px_44px_rgba(16,20,24,.35)] transition-[left,top] duration-300 motion-reduce:transition-none left-(--near) md:left-(--x)">
        <p className="flex items-center gap-2 text-lg font-medium text-white"><span className={`size-[11px] rounded-full ${red ? "bg-broken" : "bg-primary"}`} />{name}</p>
        <p className="mt-0.5 text-[15px] text-[#B7C0C6]">{text}</p>
        <span className="absolute -bottom-1.5 left-1/2 -ml-[7px] size-3.5 rotate-45 bg-night max-md:hidden" />
      </div>
    </div>
  );
}
