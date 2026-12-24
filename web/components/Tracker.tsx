"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { faultTitle } from "@/lib/faults";
import { formatDue, formatSpan, formatWhen } from "@/lib/time";
import type { Track } from "@/lib/track";
import { ShareButton } from "./ShareButton";
import { Icon, SampleTag, Screen, Sheet, outlineButton, primaryButton, roundDark, roundLight } from "./ui";

const POLL_MS = 5000;

export function Tracker({ token, initial }: { token: string; initial: Track }) {
  const [track, setTrack] = useState(initial);
  const fixed = track.status === "fixed";

  useEffect(() => {
    if (fixed) return;
    const refresh = async () => {
      if (document.hidden) return;
      try {
        const response = await fetch(`/api/track/${token}`, { cache: "no-store" });
        if (!response.ok) return;
        const next: Track = await response.json();
        // Signed URL har dafa naya hota hai. Purana rakho, warna photo har 5 second mein dobara load hogi.
        setTrack((old) => ({ ...next, photoUrl: old.photoUrl ?? next.photoUrl }));
      } catch {
        // Internet gaya: purani haalat dikhti rahe, agli dafa phir koshish hogi.
      }
    };
    const timer = setInterval(refresh, POLL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [token, fixed]);

  return fixed ? <Fixed track={track} /> : <Open track={track} />;
}

function Open({ track }: { track: Track }) {
  const { point } = track;
  const created = Date.parse(track.createdAt);
  const due = Date.parse(track.dueAt);
  const left = due - Date.parse(track.now);
  const late = left <= 0;
  const progress = Math.min(100, Math.max(3, 100 - (left / (due - created)) * 100));
  const assigned = track.status === "assigned";

  return (
    <Screen>
      <div className="relative h-[426px] flex-none overflow-hidden bg-deep">
        {track.photoUrl ? (
          <Image src={track.photoUrl} alt="Photo sent with this report" fill unoptimized className="object-cover" />
        ) : (
          <Image src="/images/wall.jpg" alt="" fill priority sizes="480px" className="object-cover" />
        )}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(8,30,118,.5),rgba(8,30,118,.1)_35%,rgba(8,30,118,.9))]" />
        <div className="absolute inset-x-[18px] top-5 flex justify-between">
          <Link href={`/p/${point.code}`} aria-label="Back to the water point" className={roundDark}>
            <Icon name="back" />
          </Link>
          <ShareButton title={`Repair at ${point.name}`} className={`${roundDark} cursor-pointer`} />
        </div>
        <div className="absolute inset-x-[22px] bottom-[50px] text-white">
          <h1 className="text-[31px] leading-[1.12] font-semibold tracking-[-0.025em]">
            {late ? "This repair is late" : `Fixed by ${formatDue(track.dueAt)}`}
          </h1>
          <div className="mt-4 mb-[9px] h-1.5 overflow-hidden rounded-md bg-white/30">
            <div className={`h-full rounded-md ${late ? "bg-broken" : "bg-white"}`} style={{ width: `${progress}%` }} />
          </div>
          <p className="text-[15px] leading-[1.45] text-[#E3EAFB]">
            {late ? `${formatSpan(-left)} past our 3-day target` : `${formatSpan(left)} left of our 3-day target`}
          </p>
        </div>
      </div>
      <Sheet>
        <div className="flex items-center gap-3.5 border-b border-line pb-[18px]">
          <span className="flex size-12 flex-none items-center justify-center rounded-full bg-mist text-primary">
            <Icon name="person" size={23} stroke={1.8} />
          </span>
          <div>
            <p className="text-[17px] leading-[1.45] font-semibold">
              {assigned ? "A technician has your report" : "Finding a technician"}
            </p>
            <p className="text-[15px] leading-[1.45] text-muted">
              {faultTitle(track.fault)}, {point.name}
            </p>
          </div>
        </div>
        {point.isSample && (
          <div>
            <SampleTag />
          </div>
        )}
        <ol>
          <Step state="done" title="Report received" lineDone={assigned}>
            {formatWhen(track.createdAt, track.now)}
            {track.affected > 1 && `. Reported by ${track.affected} people`}
          </Step>
          <Step state={assigned ? "current" : "todo"} title="Technician assigned">
            {track.assignedAt ? formatWhen(track.assignedAt, track.now) : "The manager will choose someone"}
          </Step>
          <Step state="todo" title="Tap repaired" last>
            You will see a photo here
          </Step>
        </ol>
        <ShareButton
          title={`Repair at ${point.name}`}
          label="Share this link"
          className="mt-auto flex h-[54px] w-full flex-none cursor-pointer items-center justify-center gap-2.5 rounded-button bg-mist text-[17px] font-semibold"
        />
      </Sheet>
    </Screen>
  );
}

function Step({
  state,
  title,
  children,
  lineDone = false,
  last = false,
}: {
  state: "done" | "current" | "todo";
  title: string;
  children: ReactNode;
  lineDone?: boolean;
  last?: boolean;
}) {
  const dot = {
    done: "bg-primary text-white",
    current: "border-[6px] border-primary bg-white",
    todo: "border-2 border-[#A9B5D0] bg-white",
  }[state];
  return (
    <li className="flex gap-3.5" aria-current={state === "current" ? "step" : undefined}>
      <div className="flex flex-col items-center">
        <span className={`flex size-[22px] flex-none items-center justify-center rounded-full ${dot}`}>
          {state === "done" && <Icon name="check" size={13} stroke={3.2} />}
        </span>
        {!last && <span className={`w-0.5 flex-1 ${lineDone ? "bg-primary" : "bg-line"}`} />}
      </div>
      <div className={`-mt-px ${last ? "" : "pb-[18px]"}`}>
        <p className={`text-base leading-[1.45] font-semibold ${state === "todo" ? "text-muted" : ""}`}>{title}</p>
        <p className="text-sm leading-[1.45] text-muted">{children}</p>
      </div>
    </li>
  );
}

function Fixed({ track }: { track: Track }) {
  const { point } = track;
  const [side, setSide] = useState<"before" | "after">("after");
  const [thanked, setThanked] = useState(false);
  const fixedAt = Date.parse(track.fixedAt ?? track.now);
  const hours = Math.max(1, Math.round((fixedAt - Date.parse(track.createdAt)) / 3_600_000));
  const inTime = fixedAt <= Date.parse(track.dueAt);
  const url = side === "after" ? track.fixPhotoUrl : track.photoUrl;

  return (
    <Screen>
      <div className="relative h-[min(560px,62dvh)] min-h-[320px] flex-none bg-mist">
        {url ? (
          <Image
            src={url}
            alt={side === "after" ? "The tap after the repair" : "The tap before the repair"}
            fill
            unoptimized
            className="object-cover object-[50%_45%]"
          />
        ) : (
          <p className="flex h-full items-center justify-center text-base text-muted">The photo could not be shown.</p>
        )}
        <div className="absolute top-5 left-[18px]">
          <Link href={`/p/${point.code}`} aria-label="Back to the water point" className={roundLight}>
            <Icon name="back" />
          </Link>
        </div>
        {track.photoUrl && track.fixPhotoUrl && (
          <div
            role="group"
            aria-label="Choose a photo"
            className="absolute bottom-12 left-1/2 flex -translate-x-1/2 rounded-full bg-[rgba(10,37,144,.72)] p-1"
          >
            {(["before", "after"] as const).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={side === s}
                onClick={() => setSide(s)}
                className={`h-11 cursor-pointer rounded-full px-5 text-[15px] font-semibold ${
                  side === s ? "bg-white text-ink" : "text-white"
                }`}
              >
                {s === "before" ? "Before" : "After"}
              </button>
            ))}
          </div>
        )}
      </div>
      <Sheet>
        <div>
          <h1 className="text-[32px] leading-[1.12] font-semibold tracking-[-0.025em]">
            {track.fault === "no_water" ? "The water is back" : "The repair is done"}
          </h1>
          <p className="mt-2 text-[17px] leading-[1.45] text-muted">
            {point.name} was repaired in {hours} {hours === 1 ? "hour" : "hours"},{" "}
            {inTime ? "inside" : "past"} the 3-day target.
          </p>
          {point.isSample && (
            <div className="mt-3">
              <SampleTag />
            </div>
          )}
        </div>
        <div className="mt-auto flex flex-col gap-3">
          <p role="status" className="text-[17px] leading-[1.45] font-semibold">
            {thanked ? "Thank you for checking." : "Is it running for you too?"}
          </p>
          {!thanked && (
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => setThanked(true)} className={`${primaryButton} h-14 text-base`}>
                Yes, it works
              </button>
              <Link href={`/p/${point.code}`} className={`${outlineButton} h-14 text-base`}>
                Still broken
              </Link>
            </div>
          )}
        </div>
      </Sheet>
    </Screen>
  );
}
