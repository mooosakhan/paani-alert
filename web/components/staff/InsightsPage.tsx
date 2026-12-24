"use client";

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { formatTarget, targetAdjective, type Insights } from "@paani/shared";
import { useApi } from "@/lib/staff";
import { Icon, Tag } from "../ui";
import { PageBones } from "./bones";
import { Loading, PageHead, StaleNote, card, heading, page } from "./kit";

const num = (h: number) => (h < 10 ? String(h) : String(Math.round(h)));
const BAR = 278; // sab se lambi bar, px

export function InsightsPage() {
  const { data, error, reload, waited } = useApi<Insights>("/manage/insights", 60_000);
  if (!data) return <Loading error={error} retry={reload}><PageBones /></Loading>;
  const { done, inTime, avgHours, problems } = data;
  const missed = done - inTime;
  if (done === 0 && problems.length === 0) {
    return <main className={page}><PageHead title="Nothing to show yet">Insights start after your first report.</PageHead></main>;
  }
  const repairs = [...data.repairs].sort((a, b) => a.hours - b.hours);
  const targets = new Set(repairs.map((r) => r.targetHours));
  const max = Math.max(...repairs.map((r) => Math.max(r.hours, r.targetHours)), 1);
  const most = Math.max(...problems.map((p) => p.count), 1);
  const dots = Math.min(most, 6);
  const total = problems.reduce((n, p) => n + p.count, 0);
  const top = problems[0];
  return (
    <main className={page}>
      <PageHead
        title={done === 0 ? "No repairs finished yet" : missed === 0 ? "Every repair was in time" : `${missed} ${missed === 1 ? "repair" : "repairs"} missed the target`}>
        {done > 0 ? `${done} finished in the last 30 days, ${avgHours} hours on average.` : "Finished repairs from the last 30 days show here."}
      </PageHead>
      <StaleNote error={error} />
      {done > 0 && (
        <div className="flex gap-3 max-xl:flex-col">
          <section className={`${card} min-w-0 flex-1 xl:rounded-[40px]`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className={heading}>Hours to repair</h2>
              <Tag big tone="quiet"><span aria-hidden="true" className="mr-2 w-6 border-t-[1.5px] border-dashed border-dash" />{targets.size === 1 ? `${targetAdjective([...targets][0])} target` : "Target for that problem"}</Tag>
            </div>
            <div className="-mx-2 mt-2.5 overflow-x-auto px-2 pb-1">
              <ul className="flex min-w-fit gap-3.5">
                {repairs.map((r, i) => (
                  <li key={r.id} className="min-w-16 flex-1">
                    <Link href={`/dashboard/reports/${r.id}`} title={`${r.title}: ${num(r.hours)} hours, target ${formatTarget(r.targetHours)}`} aria-label={`${r.name}, ${r.title}: ${num(r.hours)} hours, target ${formatTarget(r.targetHours)}${r.late ? ", late" : ""}`} className="flex flex-col items-center gap-3">
                      <span className="relative flex w-full flex-col items-center justify-end gap-2" style={{ height: BAR + 46 }}>
                        <span className="absolute -inset-x-[7px] border-t-[1.5px] border-dashed border-[#9AA5AD]" style={{ bottom: (r.targetHours / max) * BAR }} />
                        <span className={`relative flex h-7 items-center rounded-full px-3 text-[15px] font-medium ${r.late ? "bg-night text-white" : "bg-white"}`}>{num(r.hours)}</span>
                        <span className={`relative w-full rounded-[22px] ${waited ? "grow-up" : ""} ${r.late ? "bg-night" : "bg-primary"}`} style={{ height: Math.max(14, (r.hours / max) * BAR), "--i": i } as CSSProperties} />
                      </span>
                      <span className={`line-clamp-3 text-center text-[13px] leading-[1.3] ${r.late ? "font-medium" : "text-muted"}`}>{r.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-3 text-sm text-muted">Black ones were late.{done > repairs.length && ` The last ${repairs.length} of ${done} repairs.`}</p>
          </section>
          <dl className="flex w-[316px] flex-none flex-col gap-3 max-xl:w-full max-xl:flex-row max-sm:flex-col">
            {([["Average repair", avgHours, "h", `over ${done} ${done === 1 ? "repair" : "repairs"}`], ["Fixed in time", Math.round((inTime / done) * 100), "%", `${inTime} of ${done} repairs`]] as const).map(([label, value, unit, note], i) => (
              <div key={label} className={`flex-1 rounded-[34px] pt-[22px] pr-[22px] pb-6 pl-[26px] ${i ? "bg-white" : "bg-night text-white"}`}>
                <dt className="flex items-center justify-between text-[17px] leading-[1.45] font-medium">{label}<Icon name="arrow" size={20} /></dt>
                <dd className="mt-[22px] flex items-start text-[68px] leading-none tracking-[-0.055em]">{value}<span className={`ml-[5px] text-xl leading-[1.4] tracking-normal ${i ? "text-muted" : "text-[#A9B3BA]"}`}>{unit}</span></dd>
                <dd className={`mt-1.5 text-[15px] leading-[1.4] ${i ? "text-muted" : "text-[#A9B3BA]"}`}>{note}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {top && (
        <div className="flex gap-3 max-xl:flex-col">
          <section className={`${card} min-w-0 flex-1 xl:rounded-[40px]`}>
            <h2 className={`${heading} mb-3`}>What breaks most</h2>
            <ul className="grid gap-x-14 sm:grid-cols-2">
              {problems.map((p) => (
                <li key={p.title} className="flex items-center gap-4 py-[9px]">
                  <span className="w-[116px] flex-none truncate text-base" title={p.title}>{p.title}</span>
                  <span aria-hidden="true" className="flex flex-1 gap-[7px]">
                    {Array.from({ length: dots }, (_, i) => <span key={i} className={`size-[26px] flex-none rounded-full max-sm:size-5 ${i < Math.max(1, Math.round((p.count / most) * dots)) ? "bg-primary" : "bg-[#EDEFF1]"}`} />)}
                  </span>
                  <span className="text-base font-medium">{p.count}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="relative flex min-h-[236px] w-[480px] flex-none flex-col justify-between overflow-hidden rounded-[40px] bg-primary px-[30px] py-7 text-on-primary max-xl:w-full max-md:rounded-[28px]">
            <Image src="/images/clay-tap.webp" alt="" width={860} height={860} className="absolute -right-7 -bottom-11 h-auto w-[270px]" />
            <h2 className="display relative max-w-[260px] text-[30px]">{top.title}: {top.count} of {total} {total === 1 ? "report" : "reports"}</h2>
            <p className="relative max-w-[210px] text-base leading-[1.4]">The most common one in the last 30 days.</p>
          </section>
        </div>
      )}
    </main>
  );
}
