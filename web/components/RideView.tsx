"use client";

import type { Pin } from "@paani/shared";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createRide, type Ride, type RideKey } from "@/lib/ride";
import { assetPath } from "./links";
import { Icon, MessageScreen, SampleTag, outlineButton, primaryButton } from "./ui";

const LOOK = {
  running: { s: "ok", dot: "bg-[#2459F2]", word: "Running", text: "The taps are running." },
  repair: { s: "repair", dot: "bg-[#E0A100]", word: "In repair", text: "A technician has this job." },
  broken: { s: "broken", dot: "bg-broken", word: "Needs help", text: "This point is broken and needs help." },
} as const;
const KEYS: Record<string, RideKey> = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
const card = "bg-white shadow-[0_16px_44px_rgba(16,20,24,.14)]";

export default function RideView({ pins, base }: { pins: Pin[]; base: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const mini = useRef<HTMLCanvasElement>(null);
  const ride = useRef<Ride | null>(null);
  const [failed, setFailed] = useState(false);
  const [riding, setRiding] = useState(false);
  const [to, setTo] = useState(0);
  const [here, setHere] = useState(-1);
  const [hud, setHud] = useState({ kmh: 0, dist: 0 });

  useEffect(() => {
    const r = createRide(canvas.current!, {
      points: pins.map((p) => ({ name: p.name, s: LOOK[p.status].s })),
      mini: mini.current!,
      onHud: ({ kmh, dist }) => setHud({ kmh, dist }),
      onNear: setHere,
    });
    ride.current = r;
    if (r) r.go(0);
    else queueMicrotask(() => setFailed(true));
    return () => {
      ride.current = null;
      r?.destroy();
    };
  }, [pins]);

  useEffect(() => {
    if (!riding) return;
    const press = (on: boolean) => (e: KeyboardEvent) => {
      const key = KEYS[e.code];
      if (!key || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      ride.current?.press(key, on);
    };
    const down = press(true), up = press(false);
    const off = () => (["up", "down", "left", "right"] as const).forEach((k) => ride.current?.press(k, false)); // tab badla to cycle khud na chalti rahe
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    addEventListener("blur", off);
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
      removeEventListener("blur", off);
    };
  }, [riding]);

  if (failed) return <MessageScreen title="The ride cannot open here">This browser cannot draw 3D. <Link href={`${base}/map`} className="font-medium text-ink underline underline-offset-3">Open the map instead.</Link></MessageScreen>;

  const pick = (i: number) => {
    setTo(i);
    ride.current?.go(i);
  };
  const pad = (key: RideKey, label: string, turn: string) => (
    <button type="button" aria-label={label} onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), ride.current?.press(key, true))}
      onPointerUp={() => ride.current?.press(key, false)} onPointerCancel={() => ride.current?.press(key, false)}
      className={`flex size-[60px] cursor-pointer touch-none items-center justify-center rounded-full bg-white/94 shadow-[0_8px_22px_rgba(16,20,24,.18)] select-none ${turn}`}>
      <Icon name="back" size={24} />
    </button>
  );
  const at = here >= 0 ? pins[here] : null;
  return (
    <main className="fixed inset-0 overflow-hidden bg-[#BCD8FB]">
      <canvas ref={canvas} aria-label="3D ride through a model city. Use the arrow keys to cycle." role="img" className="absolute inset-0 size-full" />
      <Link href={base || "/"} className={`absolute top-4 left-4 flex h-[52px] items-center gap-2.5 rounded-full pr-5 pl-4 text-base font-medium md:top-6 md:left-6 ${card}`}><Icon name="back" />Leave the ride</Link>
      <div className={`absolute top-4 right-4 w-[132px] overflow-hidden rounded-[30px] md:top-6 md:right-6 md:w-[230px] ${card}`}>
        <canvas ref={mini} width={460} height={400} role="img" aria-label="Small map with the route" className="block w-full" />
        <div className="px-3 py-2.5 md:px-[18px] md:pt-3 md:pb-4">
          <p className="truncate text-sm font-medium md:text-base">{pins[to].name}</p>
          <p className="text-[13px] text-muted md:text-sm">{hud.dist} m away</p>
        </div>
      </div>

      {!riding && (
        <section className={`absolute inset-x-3 bottom-3 max-h-[62dvh] overflow-y-auto rounded-[36px] p-5 md:right-auto md:bottom-6 md:left-6 md:max-h-[calc(100dvh-120px)] md:w-[440px] md:p-[30px] ${card}`}>
          <h1 className="display text-[30px] md:text-4xl">Ride to a water point</h1>
          <p className="mt-2 text-base leading-normal text-muted">Pick a point and follow the blue line. The streets are a model. The status of each point is live.</p>
          <div role="radiogroup" aria-label="Water points" className="mt-3 flex flex-col gap-0.5">
            {pins.map((p, i) => (
              <button key={p.id} type="button" role="radio" aria-checked={to === i} onClick={() => pick(i)} className={`flex h-12 cursor-pointer items-center gap-3 rounded-full px-3 text-left text-base font-medium ${to === i ? "bg-field" : ""}`}>
                <span className={`size-3 flex-none rounded-full ${LOOK[p.status].dot}`} />
                <span className="min-w-0 flex-1 truncate">{p.name}</span>
                <span className="text-sm font-medium text-muted">{LOOK[p.status].word}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => (ride.current?.start(), setRiding(true))} className={`${primaryButton} mt-4 h-[60px]! w-full text-lg!`}><Icon name="play" size={21} />Start riding</button>
          <p className="mt-3 text-center text-sm text-muted">Arrow keys or W A S D on a computer. Buttons on a phone.</p>
        </section>
      )}
      {riding && (
        <>
          <p className={`absolute bottom-4 left-4 rounded-[20px] px-5 pt-3 pb-3.5 md:bottom-6 md:left-6 ${card}`}>
            <span className="text-[40px] leading-none font-medium tracking-[-0.03em] tabular-nums">{hud.kmh}</span> <span className="text-[15px] text-muted">km/h</span>
          </p>
          <div className="absolute right-4 bottom-4 grid grid-cols-3 gap-2.5 md:right-6 md:bottom-6">
            <span />{pad("up", "Pedal", "[&>svg]:rotate-90")}<span />
            {pad("left", "Turn left", "")}{pad("down", "Brake", "[&>svg]:-rotate-90")}{pad("right", "Turn right", "[&>svg]:rotate-180")}
          </div>
        </>
      )}
      {riding && at && (
        <section aria-live="polite" className={`absolute inset-x-3 bottom-[164px] rounded-[26px] p-5 md:inset-x-auto md:bottom-6 md:left-1/2 md:w-[420px] md:-translate-x-1/2 md:p-6 ${card}`}>
          <div className="flex items-center gap-2.5">
            <span className={`size-[13px] flex-none rounded-full ${LOOK[at.status].dot}`} />
            <h2 className="min-w-0 flex-1 text-[21px] leading-tight font-medium tracking-[-0.025em] md:text-[23px]">{at.name}</h2>
            {at.isSample && <SampleTag />}
          </div>
          <p className="mt-1.5 mb-4 text-base text-muted">{LOOK[at.status].text}</p>
          <div className="grid grid-cols-2 gap-2.5">
            <Link href={assetPath(base, at.code)} className={`${primaryButton} h-[52px]! px-2! text-[15px]!`}>{at.status === "running" ? "Report a problem" : "See the report"}</Link>
            <button type="button" onClick={() => pick((here + 1) % pins.length)} className={`${outlineButton} h-[52px]! px-2! text-[15px]!`}>Next point</button>
          </div>
        </section>
      )}
    </main>
  );
}
