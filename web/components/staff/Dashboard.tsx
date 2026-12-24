"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { formatHours, type Overview, type Pin, type PinStatus, type StaffReport } from "@paani/shared";
import { useApi } from "@/lib/staff";
import { PIN_PHOTO, PinMap } from "../PinMap";
import { Icon, Tag, Ticks, TimeTicks, outlineButton, primaryButton, roundLight } from "../ui";
import { BoardBones, PageBones } from "./bones";
import { Loading, PageHead, Segments, StaleNote, page, timeLeft } from "./kit";
import { useOrg, useStaff } from "./Shell";

const HELP_TEXT = { part: "needs a part", bigger: "needs a bigger repair", unavailable: "handed back" } as const;
const waitsForPart = (r: StaffReport) => !!r.help && !r.help.partSentAt;

export function Dashboard() {
  const { data, error, reload, waited } = useApi<Overview>("/manage/overview", 10_000);
  const org = useOrg();
  const water = org.kinds.includes("water_point");
  if (!data) return <Loading error={error} retry={reload}>{water ? <BoardBones /> : <PageBones />}</Loading>;
  const setup = data.todo.areas === 0 || data.todo.assets === 0;
  if (setup) return <Start todo={data.todo} />;
  return water ? <Repairs data={data} error={error} waited={waited} /> : <TruckBoard data={data} error={error} />;
}

function Repairs({ data, error, waited }: { data: Overview; error?: { message: string }; waited: boolean }) {
  const waiting = data.open.filter((r) => r.status === "new");
  // Jis technician ko madad chahiye woh sab se upar
  const going = data.open.filter((r) => r.status === "assigned").sort((a, b) => Number(waitsForPart(b)) - Number(waitsForPart(a)));
  return (
    <main className="flex min-w-0 flex-1 gap-5 max-lg:flex-col">
      <section className="flex w-[340px] flex-none flex-col gap-2 max-lg:order-2 max-lg:w-full">
        <div className="flex items-center justify-between gap-3 px-1 py-1.5">
          <h1 className="display text-[44px] max-md:text-[36px]">Repairs</h1>
        </div>
        <StaleNote error={error} />
        <List fresh={waited} title="Needs a technician" count={waiting.length} empty="Nothing is waiting for you.">
          {waiting.map((r) => <Row key={r.id} r={r} now={data.now} detail={r.help ? HELP_TEXT[r.help.reason] : `${r.affected} ${r.affected === 1 ? "person" : "people"} affected`} />)}
        </List>
        <List fresh={waited} title="In repair" count={going.length} empty="No repair is going on.">
          {going.map((r) => <Row key={r.id} r={r} now={data.now} detail={waitsForPart(r) ? HELP_TEXT[r.help!.reason] : (r.assigneeName ?? "")} alert={waitsForPart(r)} />)}
        </List>
        <List fresh={waited} title="Fixed in 30 days" count={data.stats.done} empty="Nothing yet.">
          {data.fixed.slice(0, 8).map((r) => <Row key={r.id} r={r} now={data.now} detail={r.reopenCount ? "was opened again" : (r.assigneeName ?? `${r.affected} affected`)} />)}
        </List>
      </section>
      <MapPanel data={data} />
    </main>
  );
}

function List({ title, count, empty, fresh, children }: { title: string; count: number; empty: string; fresh: boolean; children: ReactNode[] }) {
  return (
    <>
      <h2 className="flex items-center gap-2 px-1.5 pt-3 text-[15px] font-medium">
        {title} <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-white px-[7px] text-[13px]">{count}</span>
      </h2>
      {children.length ? <ul className={`flex flex-col gap-2 ${fresh ? "stagger" : ""}`}>{children}</ul> : <p className="px-1.5 text-[15px] text-muted">{empty}</p>}
    </>
  );
}

function Row({ r, now, detail, alert }: { r: StaffReport; now: string; detail: string; alert?: boolean }) {
  const t = timeLeft(r.dueAt, now);
  const took = r.resolvedAt ? Date.parse(r.resolvedAt) - Date.parse(r.createdAt) : null;
  const target = r.targetHours * 3_600_000;
  const late = took === null ? t.late : took > target;
  const photo = r.resolvePhotoUrl ?? r.photoUrl;
  return (
    <li>
      <Link href={`/dashboard/reports/${r.id}`} className="flex items-center gap-3.5 rounded-[26px] bg-white p-[11px]">
        <span className="relative flex size-[76px] flex-none items-center justify-center overflow-hidden rounded-[18px] bg-tint photo-wait">
          {photo ? <Image src={photo} alt="" fill unoptimized className="object-cover" /> : <Icon name={r.kind === "truck" ? "truck" : "camera"} size={28} />}
        </span>
        <span className="min-w-0 flex-1 pr-1.5">
          <span className="flex justify-between gap-2 text-[17px] leading-tight font-medium tracking-[-0.015em]">
            <span className="truncate">{r.problemTitle}</span>
            <span className={`flex-none text-[15px] ${late ? "text-broken" : ""}`}>{took === null ? t.text : formatHours(took)}</span>
          </span>
          <span className="mt-0.5 mb-2 block truncate text-sm leading-[1.45] text-muted">{r.asset.name}, <span className={alert ? "font-medium text-repair-text" : ""}>{detail}</span></span>
          {took === null ? <TimeTicks createdAt={r.createdAt} dueAt={r.dueAt} now={now} height={14} /> : <Ticks value={took / target} height={14} tone={late ? "bg-broken" : "bg-night"} />}
        </span>
      </Link>
    </li>
  );
}

const TONE = { broken: "broken", repair: "repair", running: "fixed" } as const;
const TAG = { broken: "Needs help", repair: "In repair", running: "Running" } as const;

function MapPanel({ data }: { data: Overview }) {
  const { pins, open, stats } = data;
  const [filter, setFilter] = useState<"all" | PinStatus>("all");
  const [picked, setPicked] = useState<string | null>(null);
  const count = (s: PinStatus) => pins.filter((p) => p.status === s).length;
  const shown = filter === "all" ? pins : pins.filter((p) => p.status === filter);
  const selected = shown.find((p) => p.id === picked) ?? (picked === "" ? undefined : (shown.find((p) => p.status === "broken") ?? shown[0]));
  const targets = new Set(open.concat(data.fixed).map((r) => r.targetHours));
  return (
    <section aria-label="Map of water points" className="relative min-w-0 flex-1 overflow-hidden rounded-[40px] bg-tint max-lg:order-1 max-lg:h-[62vh] max-lg:flex-none max-md:rounded-[28px] lg:sticky lg:top-5 lg:h-[calc(100dvh-40px)] lg:min-h-[600px]">
      <PinMap pins={shown} selected={selected?.id ?? null} onSelect={setPicked} />
      <div className="pointer-events-none absolute inset-x-4 top-4 flex flex-wrap items-start justify-between gap-3 *:pointer-events-auto max-md:inset-x-3 max-md:top-3">
        <div className="max-w-full overflow-x-auto rounded-full [scrollbar-width:none]">
          <Segments label="Show" value={filter} onChange={(f) => (setFilter(f), setPicked(null))}
            options={[["all", `All ${pins.length}`], ["broken", `Needs help ${count("broken")}`], ["repair", `In repair ${count("repair")}`], ["running", `Running ${count("running")}`]]} />
        </div>
        {stats.done > 0 && (
          <dl className="flex gap-2 max-md:hidden">
            {([[stats.inTimePct, "%", targets.size === 1 ? `fixed inside ${formatHours([...targets][0] * 3_600_000)}` : "fixed in time"], [stats.avgHours, "h", "average repair"]] as const).map(([v, unit, l]) => (
              <div key={l} className="flex flex-col-reverse rounded-3xl bg-white px-5 py-3.5">
                <dt className="mt-1 text-[13px] leading-[1.45] text-muted">{l}</dt>
                <dd className="flex items-start text-[32px] leading-none tracking-[-0.045em]">{v}<span className="ml-[3px] text-sm leading-[1.2] tracking-normal text-muted">{unit}</span></dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {selected && <PinCard key={selected.id} pin={selected} report={open.find((r) => r.assetId === selected.id)} now={data.now} onClose={() => setPicked("")} />}
      {shown.length === 0 && <p className="absolute inset-x-0 top-1/2 text-center font-medium">No points to show here.</p>}
    </section>
  );
}

function PinCard({ pin, report: r, now, onClose }: { pin: Pin; report?: StaffReport; now: string; onClose: () => void }) {
  const waiting = r?.status === "new";
  return (
    <article className="rise absolute bottom-4 left-4 w-[372px] max-w-[calc(100%-32px)] rounded-[32px] bg-white px-2.5 pt-2.5 pb-3.5 shadow-pop max-lg:hidden">
      <div className="photo-wait relative h-[118px] overflow-hidden rounded-3xl bg-tint">
        <Image src={r?.photoUrl ?? PIN_PHOTO[pin.status]} alt="" fill unoptimized={!!r?.photoUrl} sizes="372px" className="object-cover object-[50%_38%]" />
        <span className="absolute top-2.5 left-2.5"><Tag big tone={TONE[pin.status]}>{r && timeLeft(r.dueAt, now).late ? timeLeft(r.dueAt, now).long : TAG[pin.status]}</Tag></span>
        <button type="button" onClick={onClose} aria-label="Close" className={`${roundLight} absolute top-2 right-2 size-11!`}><Icon name="close" size={20} /></button>
      </div>
      <div className="px-2 pt-4">
        <h2 className="text-2xl leading-[1.2] font-medium tracking-[-0.035em]">{r ? `${r.problemTitle} at ${pin.name}` : `${pin.name} is running`}</h2>
        <p className="mt-[7px] mb-4 text-[15px] leading-[1.45] text-muted">
          {r
            ? `Reported ${formatHours(Date.parse(now) - Date.parse(r.createdAt))} ago by ${r.affected} ${r.affected === 1 ? "person" : "people"}. ${waiting ? "Nobody is on the way." : `${r.assigneeName} has it.`}`
            : "No open reports at this point."}
        </p>
        {r ? (
          <Link href={`/dashboard/reports/${r.id}`} className={`${primaryButton} h-[54px]! text-base!`}>{waiting ? "Assign a technician" : "See the repair"}</Link>
        ) : (
          <Link href={`/dashboard/plates?code=${encodeURIComponent(pin.code)}`} className={`${outlineButton} h-[54px]! text-base!`}>Make a new plate</Link>
        )}
      </div>
    </article>
  );
}

function TruckBoard({ data, error }: { data: Overview; error?: { message: string } }) {
  const { open, now } = data;
  const late = open.filter((r) => timeLeft(r.dueAt, now).late).length;
  const byTruck = new Map<string, StaffReport[]>();
  for (const r of open) byTruck.set(r.assetId, [...(byTruck.get(r.assetId) ?? []), r]);
  const worst = [...byTruck.values()].sort((a, b) => b.length - a.length)[0];
  const n = open.length;
  return (
    <main className={page}>
      <PageHead title={n === 0 ? "No open reports" : `${n} ${n === 1 ? "report" : "reports"}, ${late ? `${late} late` : "none late"}`}>
        {n === 0 ? "New reports show here as soon as they come in." : "The most urgent one comes first."}
      </PageHead>
      <StaleNote error={error} />
      {n > 0 && (
        <div className="overflow-x-auto rounded-[40px] bg-white px-8 py-[18px] max-md:rounded-[28px] max-md:px-5">
          <table className="w-full min-w-[640px] text-[17px]">
            <thead className="text-left text-sm text-muted">
              <tr>{["Report", "Truck", "Who has it", "Time left"].map((h) => <th key={h} className="py-3 pr-4 font-normal">{h}</th>)}</tr>
            </thead>
            <tbody>
              {open.map((r) => {
                const t = timeLeft(r.dueAt, now);
                return (
                  <tr key={r.id}>
                    <th className="py-[15px] pr-4 text-left font-normal">
                      <Link href={`/dashboard/reports/${r.id}`} className="block text-lg leading-tight font-medium tracking-[-0.02em] underline-offset-3 hover:underline">{r.problemTitle}</Link>
                      <span className="text-[15px] leading-[1.45] text-muted">{r.asset.areaName}, {r.affected} {r.affected === 1 ? "person" : "people"}</span>
                    </th>
                    <td className="pr-4">{r.asset.code}</td>
                    <td className="pr-4">{r.assigneeName ?? (r.needsManager ? "Manager only" : "Nobody yet")}{waitsForPart(r) && <span className="block text-[15px] text-repair-text">{HELP_TEXT[r.help!.reason]}</span>}</td>
                    <td><Tag big tone={t.late ? "broken" : Date.parse(r.dueAt) - Date.parse(now) < 2.5 * 3_600_000 ? "repair" : "quiet"}>{t.text}</Tag></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {data.stats.done > 0 && (
        <p className="px-2 py-1 text-[17px] text-muted">
          {data.stats.done} answered in 30 days, {data.stats.inTimePct}% in time, {data.stats.avgHours} hours on average.
        </p>
      )}
      {worst && worst.length > 1 && (
        <div className="flex min-h-[170px] flex-1 flex-col justify-end rounded-[40px] bg-primary px-8 py-7 text-on-primary max-md:rounded-[28px]">
          <h2 className="text-[30px] leading-[1.2] font-medium tracking-[-0.04em]">{worst[0].asset.name} has {worst.length} open reports</h2>
          <p className="mt-1.5 text-[17px] leading-[1.4] opacity-90">Check this truck and its route before the next trip.</p>
        </div>
      )}
    </main>
  );
}

// Nayi organization: khali table ki jagah agla qadam
function Start({ todo }: { todo: Overview["todo"] }) {
  const { me } = useStaff();
  const org = useOrg();
  const truck = !org.kinds.includes("water_point");
  const owner = me.role === "org_owner";
  const steps = [
    { done: todo.areas > 0, title: "Add your areas", text: owner ? "The parts of the city you look after." : "The owner does this in Settings.", href: owner ? "/dashboard/settings" : null },
    { done: todo.assets > 0, title: truck ? "Add your trucks" : "Add your water points", text: "Each one gets its own QR plate. Reports start as soon as the first one is added.", href: "/dashboard/plates" },
    { done: todo.team > 0, title: "Invite your technicians", text: "New reports go to the technician who covers that area.", href: "/dashboard/team" },
  ];
  const next = steps.findIndex((s) => !s.done);
  return (
    <main className="mx-auto w-full max-w-2xl">
      <PageHead title={`Set up ${org.name}`}>Three steps, then people can report.</PageHead>
      <ol className="flex flex-col gap-2">
        {steps.map((s, i) => (
          <li key={s.title} className={"flex items-center gap-4 rounded-[28px] bg-white p-3.5 pr-4"}>
            <span className={`flex size-14 flex-none items-center justify-center rounded-full text-lg font-medium ${s.done ? "bg-night text-white" : "bg-tint"}`}>{s.done ? <Icon name="check" size={20} /> : i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg leading-tight font-medium tracking-[-0.02em]">{s.title}</span>
              <span className="block text-[15px] leading-snug text-muted">{s.text}</span>
            </span>
            {!s.done && s.href && <Link href={s.href} className={`${i === next ? primaryButton : outlineButton} h-[50px]! text-base!`}>Open</Link>}
          </li>
        ))}
      </ol>
    </main>
  );
}
