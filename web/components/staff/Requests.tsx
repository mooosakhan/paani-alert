"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { formatWhen, REQUEST_STEPS, type Kind, type Offer, type RequestGroupView, type RequestsPage, type RequestStatus } from "@paani/shared";
import { staffApi, useAction, useApi } from "@/lib/staff";
import { STEP_NAMES } from "../request-text";
import { ErrorText, Icon, outlineButton, primaryButton } from "../ui";
import { SplitBones } from "./bones";
import { Loading, PageHead, StaleNote, TextField, card, heading, page } from "./kit";
import { useOrg } from "./Shell";

type Step = { question: string; text: string; next?: [RequestStatus, string] };
const stepsFor = (short: string): Record<Kind, Record<RequestStatus, Step>> => ({
  water_point: {
    received: { question: "What happens next?", text: "Someone has to see the place before a decision.", next: ["visit", "Plan a site visit"] },
    visit: { question: `Is this place right for a ${short}?`, text: "Check water, power, space and who will look after it.", next: ["approved", `Approve the ${short}`] },
    approved: { question: `Is the ${short} ready?`, text: "Mark it once people can drink from it.", next: ["running", "Mark as running"] },
    running: { question: `The ${short} is running`, text: "Add it as a water point, so people can report from it." },
    declined: { question: "Request declined", text: "Everyone who asked can read the reason on their link.", next: ["received", "Open it again"] },
  },
  truck: {
    received: { question: "What happens next?", text: "Call and check what they need.", next: ["visit", "Start checking"] },
    visit: { question: "Can a tanker go there?", text: "Check the road, the route and the amount of water.", next: ["approved", "Approve it"] },
    approved: { question: "Has the tanker been there?", text: "Mark it once the water is delivered.", next: ["running", "Mark as delivered"] },
    running: { question: "The water was delivered", text: "Everyone who asked can see it on their link." },
    declined: { question: "Request declined", text: "Everyone who asked can read the reason on their link.", next: ["received", "Open it again"] },
  },
});

export function Requests() {
  const org = useOrg();
  const { data, error, reload, waited } = useApi<RequestsPage>("/manage/requests", 20_000);
  const [picked, setPicked] = useState<string | null>(null);
  if (!data) return <Loading error={error} retry={reload}><SplitBones /></Loading>;
  const water = org.kinds.includes("water_point");
  const title = water ? (data.offer.short === "plant" ? "New plants" : "New facilities") : "Tanker requests";
  const groups = data.groups;
  if (groups.length === 0) {
    return <main className={page}><PageHead title={title}>No requests yet. People can ask from your website, and areas with the most requests come first.</PageHead></main>;
  }
  const group = groups.find((g) => g.id === picked) ?? groups[0];
  return (
    <main className="flex min-w-0 flex-1 gap-5 max-lg:flex-col">
      <section className="w-[390px] flex-none max-lg:w-full">
        <PageHead title={title}>Areas with the most requests come first.</PageHead>
        <StaleNote error={error} />
        <ul className={`flex flex-col gap-2 ${waited ? "stagger" : ""}`}>
          {groups.map((g) => {
            const on = g.id === group.id;
            return (
              <li key={g.id}>
                <button type="button" aria-pressed={on} onClick={() => setPicked(g.id)} className={`flex w-full cursor-pointer items-center gap-4 rounded-[32px] py-3.5 pr-5 pl-3.5 text-left transition-colors ${on ? "bg-night text-white" : "bg-white"}`}>
                  <span className="flex size-[72px] flex-none items-center justify-center rounded-3xl bg-primary text-[30px] font-medium tracking-[-0.04em] text-on-primary">{g.count}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[19px] leading-tight font-medium tracking-[-0.02em]">{g.areaName}</span>
                    <span className={`block truncate text-[15px] leading-[1.45] ${on ? "text-[#A9B3BA]" : "text-muted"}`}>{g.requests[0]?.landmark}</span>
                  </span>
                  <span className={`text-sm ${on ? "text-[#A9B3BA]" : "text-muted"}`}>{STEP_NAMES[g.kind][g.status]}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <Group key={group.id} g={group} offer={data.offer} reload={reload} />
    </main>
  );
}

function Group({ g, offer, reload }: { g: RequestGroupView; offer: Offer; reload: () => Promise<void> }) {
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const { busy, error, run } = useAction();
  const step = stepsFor(offer.short)[g.kind][g.status];
  const at = REQUEST_STEPS.indexOf(g.status);
  const now = new Date().toISOString();
  const water = g.kind === "water_point";
  const source = g.requests.find((r) => r.source)?.source;
  const move = (status: RequestStatus) =>
    run(async () => {
      await staffApi(`/manage/requests/${g.id}/status`, "POST", { status, ...(status === "declined" && { reason }) });
      await reload();
      setDeclining(false);
    });
  return (
    <section className="flex min-w-0 flex-1 flex-col gap-3">
      <div className="relative flex min-h-[300px] flex-col justify-between gap-8 overflow-hidden rounded-[40px] bg-primary px-[34px] py-8 text-on-primary max-md:rounded-[28px] max-md:p-6">
        {water ? (
          <>
            <Image src="/images/rings.webp" alt="" width={1600} height={521} className="absolute -right-[30px] -bottom-[34px] h-auto w-[440px] max-w-none max-md:hidden" />
            <Image src="/images/drops-a.webp" alt="" width={460} height={478} className="absolute top-11 right-[404px] h-auto w-[104px] max-xl:hidden" />
            <Image src="/images/clay-matka.webp" alt="" width={860} height={860} className="absolute right-1.5 -bottom-16 h-auto w-[366px] max-md:-top-7 max-md:-right-9 max-md:bottom-auto max-md:w-[180px]" />
          </>
        ) : <span className="absolute right-10 bottom-4 opacity-90 max-md:hidden"><Icon name="truck" size={190} stroke={0.7} /></span>}
        <div className="relative">
          <h2 className="text-[68px] leading-none font-medium tracking-[-0.05em] max-md:text-[44px]">{g.areaName}</h2>
          <p className="mt-2 max-w-[420px] text-[19px] leading-[1.4]">{g.requests[0]?.landmark}</p>
        </div>
        <dl className="relative flex flex-wrap gap-x-12 gap-y-4">
          {[[`${g.count} ${g.count === 1 ? "request" : "requests"}`, "From this area"], [g.requests[0]?.people ?? "", water ? "People would use it" : "People need it"]].map(([v, l]) => (
            <div key={l} className="flex flex-col-reverse"><dt className="text-[15px] leading-[1.4]">{l}</dt><dd className="text-[30px] leading-[1.1] tracking-[-0.04em]">{v}</dd></div>
          ))}
        </dl>
      </div>
      <ol className="flex gap-2.5 rounded-[36px] bg-white px-[30px] py-[26px] max-md:rounded-[28px] max-md:p-5">
        {REQUEST_STEPS.map((s, i) => (
          <li key={s} className="flex-1" aria-current={i === at ? "step" : undefined}>
            <span className={`block h-3 rounded-xl transition-colors duration-500 ${i <= at ? "bg-night" : "bg-[#DDE2E6]"}`} />
            <span className={`mt-3 block text-base leading-tight font-medium max-md:text-sm ${i <= at ? "" : "text-muted"}`}>{STEP_NAMES[g.kind][s]}</span>
          </li>
        ))}
      </ol>
      <div className="flex gap-3 max-xl:flex-col">
      {source && (
        <div className={`${card} flex-1`}>
          <h3 className="text-[22px] leading-[1.2] font-medium tracking-[-0.025em]">Where people get water now</h3>
          <p className="mt-5 max-w-[360px] text-[34px] leading-[1.12] tracking-[-0.04em] break-words max-md:text-2xl">{source}</p>
        </div>
      )}
      <div className={`${card} flex flex-[1.25] flex-col`}>
        <h3 className="text-[22px] leading-[1.2] font-medium tracking-[-0.025em]">{declining ? "Why not?" : step.question}</h3>
        <p className="mt-2.5 text-base leading-[1.45] text-muted">{declining ? "A reason is needed before you can send the answer." : step.text}</p>
        {g.reason && <p className="mt-3 rounded-[22px] bg-field px-5 py-3.5">{g.reason}</p>}
        {declining && (
          <div className="mt-[18px]"><TextField label="Reason people will see" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: a plant opens 300 m away in March" /></div>
        )}
        {error && <div className="mt-3"><ErrorText>{error}</ErrorText></div>}
        <div className="mt-auto flex flex-wrap gap-2.5 pt-5">
          {declining ? (
            <>
              <button type="button" disabled={busy || !reason.trim()} aria-busy={busy} onClick={() => move("declined")} className={primaryButton}>Send the answer</button>
              <button type="button" onClick={() => setDeclining(false)} className={outlineButton}>Go back</button>
            </>
          ) : (
            <>
              {step.next && <button type="button" disabled={busy} aria-busy={busy} onClick={() => move(step.next![0])} className={g.status === "declined" ? outlineButton : primaryButton}>{step.next[1]}</button>}
              {g.status !== "declined" && g.status !== "running" && <button type="button" onClick={() => setDeclining(true)} className={outlineButton}>Decline</button>}
              {g.status === "running" && g.kind === "water_point" && !g.assetId && <Link href={`/dashboard/plates?request=${g.id}&area=${g.areaKey}`} className={primaryButton}>Add the point and make its plate</Link>}
              {g.assetId && <p className="font-medium text-fixed">Its water point is added.</p>}
            </>
          )}
        </div>
      </div>
      </div>
      <div className={card}>
        <h3 className={`${heading} mb-4`}>Who asked</h3>
        <ul className="flex flex-col gap-2">
          {g.requests.map((r, i) => (
            <li key={i} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1 rounded-[26px] bg-field px-5 py-4">
              <span className="min-w-0 flex-1 basis-60">
                <span className="block text-[17px] leading-tight font-medium break-words">{r.landmark}</span>
                {r.need && <span className="block text-[15px] leading-[1.45] text-muted">Needs: {r.need}</span>}
                {r.source && <span className="block text-[15px] leading-[1.45] break-words text-muted">Water now: {r.source}</span>}
                <span className="block text-sm text-muted">{r.people} people. {formatWhen(r.at, now)}</span>
              </span>
              <span className="flex gap-4 text-base font-medium underline underline-offset-3">
                {r.lat !== null && <a href={`https://www.google.com/maps/search/?api=1&query=${r.lat},${r.lng}`} target="_blank" rel="noreferrer">Map</a>}
                {r.phone && <a href={`tel:${r.phone}`}>{r.phone}</a>}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
