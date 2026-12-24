"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { formatClock, formatDue, formatHours, formatSpan, formatSpanExact, formatWhen, targetAdjective, type Track } from "@paani/shared";
import { fetchTrack, post, SendError } from "@/lib/client";
import { assetPath, trackPath } from "./links";
import { MyReportsLink } from "./MyReportsLink";
import { ShareButton } from "./ShareButton";
import { StillBroken } from "./StillBroken";
import {
  BrandHeader, ErrorText, Icon, SampleTag, Screen, Sheet, outlineButton, primaryButton, roundDark, roundLight,
} from "./ui";
import { WhatsAppButton } from "./WhatsAppButton";

const POLL_MS = 5000;
const HASH = "#still-broken";
type Props = { track: Track; base: string };

export function Tracker({ token, base, initial }: { token: string; base: string; initial: Track }) {
  const router = useRouter();
  const [track, setTrack] = useState(initial);
  const [asking, setAsking] = useState(false);
  const resolved = track.status === "resolved";

  const refresh = useCallback(async () => {
    if (document.hidden) return;
    try {
      const next = await fetchTrack(token);
      if (next) setTrack(next);
    } catch {
      // Internet gaya: purani haalat dikhti rahe, agli dafa phir koshish hogi.
    }
  }, [token]);

  useEffect(() => {
    // Theek ho chuki report baar baar mat poocho, magar koi wapas aaye to taza haalat dikhao.
    const timer = resolved ? undefined : setInterval(refresh, POLL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [refresh, resolved]);

  // Phone ka back button "Still broken" se wapas isi report par laye.
  useEffect(() => {
    const onPop = () => setAsking(window.location.hash === HASH);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function ask() {
    window.history.pushState(null, "", HASH);
    setAsking(true);
    window.scrollTo(0, 0);
  }

  async function follow(next: string) {
    if (next !== token) return router.replace(trackPath(base, next)); // usi masle ki nayi report mein jur gayi
    await refresh();
    window.history.back();
  }

  if (asking) return <StillBroken token={token} track={track} onBack={() => window.history.back()} onFollow={follow} />;
  if (resolved) return <Resolved token={token} track={track} base={base} onStillBroken={ask} />;
  return track.asset.kind === "truck" ? <TruckOpen track={track} base={base} /> : <Open track={track} base={base} />;
}

function Unsafe({ track }: { track: Track }) {
  if (!track.unsafe) return null;
  return (
    <p className="rounded-button bg-broken-bg px-4 py-3 text-[15px] leading-snug font-semibold text-broken">
      Do not drink this water until the repair is confirmed.
    </p>
  );
}

const saveButton =
  "flex h-[54px] w-full flex-none cursor-pointer items-center justify-center gap-2.5 rounded-button bg-mist text-[17px] font-semibold";

function Open({ track, base }: Props) {
  const { asset, org } = track;
  const target = targetAdjective(track.targetHours);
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
        <div className="absolute inset-0 bg-linear-to-b from-deep/50 via-deep/10 via-35% to-deep/90" />
        <div className="absolute inset-x-[18px] top-5 flex justify-between">
          <Link href={assetPath(base, asset.code)} aria-label="Back to the water point" className={roundDark}>
            <Icon name="back" />
          </Link>
          <ShareButton title={`Repair at ${asset.name}`} className={`${roundDark} cursor-pointer`} />
        </div>
        <div className="absolute inset-x-[22px] bottom-[50px] text-white">
          <h1 className="text-[31px] leading-[1.12] font-semibold tracking-[-0.025em]">
            {late ? "This repair is late" : `Fixed by ${formatDue(track.dueAt)}`}
          </h1>
          <div className="mt-4 mb-[9px] h-1.5 overflow-hidden rounded-md bg-white/30">
            <div className={`h-full rounded-md ${late ? "bg-broken" : "bg-white"}`} style={{ width: `${progress}%` }} />
          </div>
          <p className="text-[15px] leading-[1.45] text-white/90">
            {late ? `${formatSpan(-left)} past our ${target} target` : `${formatSpan(left)} left of our ${target} target`}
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
              {track.problemTitle}, {asset.name}
            </p>
          </div>
        </div>
        {asset.isSample && (
          <div>
            <SampleTag />
          </div>
        )}
        <Unsafe track={track} />
        <ol>
          <Step state="done" title="Report received" lineDone={assigned}>
            {formatWhen(track.createdAt, track.now)}
            {track.affected > 1 && `. Reported by ${track.affected} people`}
          </Step>
          {track.reopenCount > 0 && (
            <Step state="done" title="Opened again" lineDone={assigned}>
              The first deadline still counts
            </Step>
          )}
          <Step state={assigned ? "current" : "todo"} title="Technician assigned">
            {track.assignedAt ? formatWhen(track.assignedAt, track.now) : "The manager will choose someone"}
          </Step>
          <Step state="todo" title="Tap repaired" last>
            You will see a photo here
          </Step>
        </ol>
        <div className="mt-auto flex flex-col gap-2.5">
          <WhatsAppButton text="Follow this repair" className={saveButton} />
          <MyReportsLink org={org.slug} base={base} />
        </div>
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
    done: "bg-primary text-on-primary",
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

// Truck: waqt chhota hota hai aur jawab likha hua aata hai.
function TruckOpen({ track, base }: Props) {
  const { asset, org } = track;
  const left = Date.parse(track.dueAt) - Date.parse(track.now);
  const late = left <= 0;
  const soon = Date.parse(track.dueAt) - Date.parse(track.createdAt) < 24 * 3_600_000;
  const target = targetAdjective(track.targetHours);
  const assigned = track.status === "assigned";

  return (
    <Screen>
      <div className="relative">
        <BrandHeader org={org.name} title={late ? "This answer is late" : `Answer by ${soon ? formatClock(track.dueAt) : formatDue(track.dueAt)}`} tall>
          {late ? `${formatSpanExact(-left)} past our ${target} target` : `${formatSpanExact(left)} left of a ${target} target`}
        </BrandHeader>
        <Link href={assetPath(base, asset.code)} aria-label="Back to the truck" className={`${roundLight} absolute top-5 left-[18px]`}>
          <Icon name="back" />
        </Link>
      </div>
      <Sheet>
        <div className="flex items-center gap-3.5 border-b border-line pb-[18px]">
          <span className="flex size-12 flex-none items-center justify-center rounded-full bg-mist text-primary">
            <Icon name="truck" size={24} stroke={1.8} />
          </span>
          <div>
            <p className="text-[17px] leading-[1.45] font-semibold">{track.problemTitle}</p>
            <p className="text-[15px] leading-[1.45] text-muted">{[asset.name, asset.routeLabel].filter(Boolean).join(", ")}</p>
          </div>
        </div>
        {asset.isSample && <SampleTag />}
        <Unsafe track={track} />
        <ol>
          <Step state="done" title="Report received" lineDone={assigned}>
            {formatWhen(track.createdAt, track.now)}
            {track.affected > 1 && `. Reported by ${track.affected} people`}
          </Step>
          {track.reopenCount > 0 && (
            <Step state="done" title="Opened again" lineDone={assigned}>
              The first deadline still counts
            </Step>
          )}
          <Step state={assigned ? "current" : "todo"} title="Checking with the driver">
            {assigned ? "A dispatcher has your report" : "The manager will look at this first"}
          </Step>
          <Step state="todo" title="Answer" last>
            A new time, or the reason
          </Step>
        </ol>
        <div className="mt-auto flex flex-col gap-2.5">
          <WhatsAppButton text="Follow this report" className={saveButton} />
          <MyReportsLink org={org.slug} base={base} />
        </div>
      </Sheet>
    </Screen>
  );
}

function Resolved({ token, track, base, onStillBroken }: Props & { token: string; onStillBroken: () => void }) {
  const { asset, org } = track;
  const isTruck = asset.kind === "truck";
  const [side, setSide] = useState<"before" | "after">("after");
  const [check, setCheck] = useState<"ask" | "sending" | "thanked">("ask");
  const [error, setError] = useState<string | null>(null);
  const resolvedAt = Date.parse(track.resolvedAt ?? track.now);
  const took = formatHours(resolvedAt - Date.parse(track.createdAt));
  const target = `${resolvedAt <= Date.parse(track.dueAt) ? "inside" : "past"} the ${targetAdjective(track.targetHours)} target`;
  const both = track.photoUrl && track.resolvePhotoUrl;
  const url = both && side === "before" ? track.photoUrl : track.resolvePhotoUrl;

  async function works() {
    setCheck("sending");
    setError(null);
    try {
      await post(`/track/${token}/works`, {});
      setCheck("thanked");
    } catch (e) {
      setError(e instanceof SendError ? e.message : "We could not send this. Please try again.");
      setCheck("ask");
    }
  }

  return (
    <Screen>
      <div className="relative flex-none">
        {isTruck ? (
          <BrandHeader org={org.name} title="Here is your answer" tall>
            {asset.name} answered in {took}, {target}.
          </BrandHeader>
        ) : (
          <div className="relative h-[min(560px,62dvh)] min-h-[320px] bg-mist">
            {url ? (
              <Image
                src={url}
                alt={side === "after" ? "The tap after the repair" : "The tap before the repair"}
                fill
                unoptimized
                className="object-cover object-[50%_45%]"
              />
            ) : (
              <p className="flex h-full items-center justify-center text-base text-muted">No photo was saved for this repair.</p>
            )}
            {both && (
              <div
                role="group"
                aria-label="Choose a photo"
                className="absolute bottom-12 left-1/2 flex -translate-x-1/2 rounded-full bg-deep/72 p-1"
              >
                {(["before", "after"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={side === s}
                    onClick={() => setSide(s)}
                    className={`h-11 cursor-pointer rounded-full px-5 text-[15px] font-semibold ${side === s ? "bg-white text-ink" : "text-white"}`}
                  >
                    {s === "before" ? "Before" : "After"}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <Link href={assetPath(base, asset.code)} aria-label="Back to the first page" className={`${roundLight} absolute top-5 left-[18px]`}>
          <Icon name="back" />
        </Link>
      </div>
      <Sheet>
        {isTruck ? (
          <p className="text-[15px] leading-[1.45] font-semibold text-muted">{track.problemTitle}</p>
        ) : (
          <div>
            <h1 className="text-[32px] leading-[1.12] font-semibold tracking-[-0.025em]">
              {track.problemKey === "no_water" ? "The water is back" : "The repair is done"}
            </h1>
            <p className="mt-2 text-[17px] leading-[1.45] text-muted">
              {asset.name} was repaired in {took}, {target}.
            </p>
          </div>
        )}
        {track.answerText && <p className="text-xl leading-[1.4] font-semibold break-words whitespace-pre-line">{track.answerText}</p>}
        {asset.isSample && <SampleTag />}
        <div className="mt-auto flex flex-col gap-3">
          <ErrorText>{error}</ErrorText>
          <p role="status" className="text-[17px] leading-[1.45] font-semibold">
            {check === "thanked" ? "Thank you for checking." : isTruck ? "Did this solve it?" : "Is it running for you too?"}
          </p>
          {check !== "thanked" && (
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" onClick={works} disabled={check === "sending"} className={`${primaryButton} h-14 text-base`}>
                {isTruck ? "Yes, thank you" : "Yes, it works"}
              </button>
              <button type="button" onClick={onStillBroken} disabled={check === "sending"} className={`${outlineButton} h-14 text-base`}>
                {isTruck ? "Still a problem" : "Still broken"}
              </button>
            </div>
          )}
        </div>
      </Sheet>
    </Screen>
  );
}
