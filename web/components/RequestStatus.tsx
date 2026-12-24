"use client";

import { formatWhen, REQUEST_STEPS, type PublicOrg, type PublicRequest, type RequestStatus as Status } from "@paani/shared";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getPublic, saveReport } from "@/lib/client";
import { assetPath, myReportsPath } from "./links";
import { WhatsAppButton } from "./WhatsAppButton";
import { Cloud, Facts, Icon, Step, TopBar, primaryButton, roundLight, textLink } from "./ui";

const titles = ({ kind, offer }: PublicRequest): Record<Status, string> =>
  kind === "truck"
    ? { received: "We have your request", visit: "We are checking the route", approved: "A tanker is coming", running: "The water was delivered", declined: "Not this time" }
    : { received: "We have your request", visit: "A site visit is next", approved: `Your area gets a ${offer.short}`, running: `The new ${offer.short} is running`, declined: "Not this time" };
const stepsOf = ({ kind, offer }: PublicRequest): [string, string][] =>
  kind === "truck"
    ? [["Request received", ""], ["Being checked", "The team looks at the road and the amount"], ["Decision", "Yes or no, always with the reason"], ["Delivered", "The tanker has been there"]]
    : [["Request received", ""], ["Site visit", "The team checks water, power and space"], ["Decision", "Yes or no, always with the reason"], [`${offer.short[0].toUpperCase()}${offer.short.slice(1)} running`, "It gets its own QR plate"]];

export function RequestStatus({ org, base, token, first }: { org: PublicOrg; base: string; token: string; first: PublicRequest }) {
  const [r, setR] = useState(first);
  const closed = r.status === "declined" || r.status === "running";

  useEffect(() => saveReport(org.slug, token, "requests"), [org.slug, token]);
  useEffect(() => {
    if (closed) return;
    const timer = setInterval(() => document.visibilityState === "visible" && getPublic<PublicRequest>(`/requests/${token}`).then(setR, () => {}), 30_000);
    return () => clearInterval(timer);
  }, [closed, token]);

  const truck = r.kind === "truck";
  const when = (s: Status) => r.steps.find((x) => x.status === s)?.at;
  const at = r.status === "declined" ? 2 : REQUEST_STEPS.indexOf(r.status);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col lg:max-w-[1040px]">
      <TopBar left={<Link href={myReportsPath(base)} aria-label="My reports" className={roundLight}><Icon name="back" /></Link>} title={org.name} />
      <div className="flex flex-1 flex-col gap-2 px-3 pt-3.5 pb-[18px] lg:grid lg:flex-none lg:grid-cols-2 lg:gap-3">
        <div className="relative flex min-h-[178px] flex-col justify-end overflow-hidden rounded-[32px] bg-primary px-[22px] py-6 text-on-primary lg:min-h-[420px] lg:rounded-[40px] lg:p-8">
          <Cloud className="-top-10 -right-[54px] w-[210px] lg:w-[340px]" />
          <h1 className="display relative max-w-[240px] text-4xl lg:max-w-[340px] lg:text-[52px]">{titles(r)[r.status]}</h1>
          <p className="relative mt-2 text-[15px] leading-[1.4]">{truck ? "Water tanker" : `New ${r.offer.name}`}, {r.areaName}, {r.landmark}</p>
        </div>
        <div className="flex flex-1 flex-col gap-2">
          {r.need && <div className="rounded-[28px] bg-white px-5 py-[18px]"><p className="text-sm text-muted">You asked for</p><p className="mt-1 text-[17px] leading-[1.45] font-medium">{r.need}</p></div>}
          <Facts items={[[`${r.count} ${r.count === 1 ? "request" : "requests"}`, "From the same area"], [r.people, "People would use it"]]} />
          {r.reason && <div className="rounded-[28px] bg-white px-5 py-[18px]"><p className="text-sm text-muted">The reason</p><p className="mt-1 text-[17px] leading-[1.45] font-medium">{r.reason}</p></div>}
          <ol className="rounded-[28px] bg-white p-[18px]">
            {stepsOf(r).map(([title, text], i) => {
              const status = i === 2 && r.status === "declined" ? "declined" : REQUEST_STEPS[i];
              if (r.status === "declined" && i === 3) return null;
              const time = when(status);
              return (
                <Step key={title} state={i < at || closed ? "done" : i === at ? "current" : "todo"} title={status === "declined" ? "Declined" : title} last={i === (r.status === "declined" ? 2 : 3)}>
                  {time ? formatWhen(time, r.now) : text}
                </Step>
              );
            })}
          </ol>
          {!truck && !closed && <p className="px-2 pt-1 text-sm leading-[1.45] text-muted">Repairs have a target in days. A new {r.offer.short} takes longer.</p>}
          <div className="mt-auto flex flex-col gap-1 pt-3">
            {r.pointCode && <Link href={assetPath(base, r.pointCode)} className={`${primaryButton} mb-1.5`}>See the new point</Link>}
            <WhatsAppButton text={`My request to ${org.name}`} />
            <Link href={myReportsPath(base)} className={textLink}>My reports</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
