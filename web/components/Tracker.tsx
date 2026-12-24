"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { formatClock, formatDue, formatHours, formatSpan, formatSpanExact, formatWhen, targetAdjective, type Track } from "@paani/shared";
import { fetchTrack, post, SendError } from "@/lib/client";
import { assetPath, trackPath } from "./links";
import { MyReportsLink } from "./MyReportsLink";
import { ShareButton } from "./ShareButton";
import { Avatar } from "./staff/kit";
import { StillBroken } from "./StillBroken";
import {
  Actions, Body, BrandCard, Cloud, ErrorText, Icon, PhotoBox, PhotoButtons, SampleTag, Screen, Step, Ticks, TopBar, outlineButton, primaryButton, roundLight, timeShare,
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
  return <Open track={track} base={base} />;
}

// Khuli report. Truck par waqt chhota hota hai aur jawab likha hua aata hai.
function Open({ track, base }: Props) {
  const { asset, org } = track;
  const truck = asset.kind === "truck";
  const target = targetAdjective(track.targetHours);
  const left = Date.parse(track.dueAt) - Date.parse(track.now);
  const { late, value } = timeShare(track.createdAt, track.dueAt, track.now);
  const span = truck ? formatSpanExact : formatSpan;
  const soon = Date.parse(track.dueAt) - Date.parse(track.createdAt) < 24 * 3_600_000;
  const due = truck && soon ? formatClock(track.dueAt) : formatDue(track.dueAt);
  const assigned = track.status === "assigned";
  const text = late ? `${span(-left)} past our ${target} target` : `${span(left)} left of our ${target} target`;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col lg:max-w-[1040px]">
      <TopBar
        left={<Link href={assetPath(base, asset.code)} aria-label={truck ? "Back to the truck" : "Back to the water point"} className={roundLight}><Icon name="back" /></Link>}
        title={asset.name}
        right={<ShareButton title={`${truck ? "Report about" : "Repair at"} ${asset.name}`} />}
      />
      <div className="flex flex-1 flex-col gap-2.5 px-3 pt-3.5 pb-[18px] lg:grid lg:flex-none lg:grid-cols-2 lg:items-stretch lg:gap-3">
        <div className="relative flex flex-col justify-between gap-[34px] overflow-hidden rounded-[32px] bg-primary px-[22px] pt-6 pb-[22px] text-on-primary lg:min-h-[420px] lg:rounded-[40px] lg:p-8">
          {!truck && <Cloud className="-top-[46px] -right-[58px] w-[196px] lg:w-[270px]" />}
          <div className="relative">
            {truck && <p className="mb-[34px] flex items-center gap-2.5 text-base font-medium"><Icon name="truck" size={24} />{org.name}</p>}
            <h1 className="display text-[38px] lg:mt-[110px] lg:text-[52px]">{late ? <>This {truck ? "answer" : "repair"}<br />is late</> : <>{truck ? "Answer by" : "Fixed by"}<br />{due}</>}</h1>
          </div>
          <div className="relative">
            <Ticks value={late ? 0 : value} height={34} tone="bg-on-primary" rest="bg-on-primary/30" label={text} />
            <p className="mt-3 text-[15px] leading-[1.4] font-medium">{text}</p>
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-2.5">
          <div className="flex items-center gap-3.5 rounded-[26px] bg-white p-4">
            <Avatar icon={truck ? "truck" : "person"} />
            <div className="min-w-0">
              <p className="text-[17px] leading-tight font-medium tracking-[-0.015em]">
                {truck ? track.problemTitle : assigned ? "A technician has your report" : "Finding a technician"}
              </p>
              <p className="text-sm leading-[1.45] text-muted">{(truck ? [asset.name, asset.routeLabel] : [track.problemTitle, asset.areaName]).filter(Boolean).join(", ")}</p>
            </div>
          </div>
          {track.unsafe && <p className="rounded-[26px] bg-broken px-5 py-4 text-[15px] leading-snug font-medium text-white">Do not drink this water until the repair is confirmed.</p>}
          <ol className="rounded-[28px] bg-white p-5">
            <Step state="done" title="Report received">
              {formatWhen(track.createdAt, track.now)}
              {track.affected > 1 && `. Reported by ${track.affected} people`}
            </Step>
            {track.reopenCount > 0 && <Step state="done" title="Opened again">The first deadline still counts</Step>}
            {truck ? (
              <Step state={assigned ? "current" : "todo"} title="Checking with the driver">{assigned ? "A dispatcher has your report" : "The manager will look at this first"}</Step>
            ) : (
              <Step state={assigned ? "current" : "todo"} title="Technician assigned">{track.assignedAt ? formatWhen(track.assignedAt, track.now) : "The manager will choose someone"}</Step>
            )}
            <Step state="todo" title={truck ? "Answer" : "Tap repaired"} last>{truck ? "A new time, or the reason" : "You will see a photo here"}</Step>
          </ol>
          {asset.isSample && <div className="flex px-1.5 pt-1"><SampleTag /></div>}
          <div className="mt-auto flex flex-col gap-1 pt-3">
            <WhatsAppButton text={truck ? "Follow this report" : "Follow this repair"} />
            <MyReportsLink org={org.slug} base={base} />
          </div>
        </div>
      </div>
    </main>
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

  const back = <Link href={assetPath(base, asset.code)} aria-label="Back to the first page" className={roundLight}><Icon name="back" /></Link>;
  return (
    <Screen split>
      {isTruck ? (
        <BrandCard org={org.name} title="Here is your answer" className="min-h-[280px]">{asset.name} answered in {took}, {target}.</BrandCard>
      ) : (
        <PhotoBox className="h-[min(520px,60dvh)] min-h-[320px]">
          {url ? (
            <Image src={url} alt={side === "after" ? "The tap after the repair" : "The tap before the repair"} fill unoptimized className="object-cover object-[50%_40%]" />
          ) : (
            <p className="flex h-full items-center justify-center px-8 text-center text-base">No photo was saved for this repair.</p>
          )}
          <PhotoButtons>{back}</PhotoButtons>
          {both && (
            <div role="group" aria-label="Choose a photo" className="absolute bottom-4 left-1/2 flex -translate-x-1/2 rounded-full bg-white p-[5px]">
              {(["before", "after"] as const).map((s) => (
                <button key={s} type="button" aria-pressed={side === s} onClick={() => setSide(s)}
                  className={`h-11 cursor-pointer rounded-full px-[22px] text-[15px] font-medium ${side === s ? "bg-night text-white" : ""}`}>
                  {s === "before" ? "Before" : "After"}
                </button>
              ))}
            </div>
          )}
        </PhotoBox>
      )}
      <Body>
        <div className="flex flex-col items-start gap-2.5 px-1.5">
          {isTruck ? (
            <p className="text-[15px] leading-[1.45] text-muted">{track.problemTitle}</p>
          ) : (
            <>
              <h1 className="display text-4xl">{track.problemKey === "no_water" ? "The water is back" : "The repair is done"}</h1>
              <p className="text-base leading-[1.45] text-muted">{asset.name} was repaired in {took}, {target}.</p>
            </>
          )}
          {track.answerText && <p className="text-[22px] leading-[1.3] font-medium tracking-[-0.025em] break-words whitespace-pre-line">{track.answerText}</p>}
          {asset.isSample && <SampleTag />}
        </div>
        <Actions>
          <ErrorText>{error}</ErrorText>
          <p role="status" className="px-1.5 pb-1 text-base font-medium">
            {check === "thanked" ? "Thank you for checking." : isTruck ? "Did this solve it?" : "Is it running for you too?"}
          </p>
          {check !== "thanked" && (
            <div className="flex gap-2.5">
              <button type="button" onClick={onStillBroken} disabled={check === "sending"} className={`${outlineButton} flex-1! px-3!`}>{isTruck ? "Still a problem" : "Still broken"}</button>
              <button type="button" onClick={works} disabled={check === "sending"} className={`${primaryButton} flex-[1.35]! px-3!`}>{isTruck ? "Yes, thank you" : "Yes, it works"}</button>
            </div>
          )}
        </Actions>
      </Body>
    </Screen>
  );
}
