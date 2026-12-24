"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { formatHours, formatWhen, targetAdjective, type ReportDetail, type ReportEventView, type StaffReport, type TeamPage } from "@paani/shared";
import { SendError } from "@/lib/client";
import { staffApi, useAction, useApi } from "@/lib/staff";
import { PhotoInput } from "../PhotoInput";
import { Bone, Waiting } from "../Loader";
import { ErrorText, Icon, Step, dashedButton, nightButton, outlineButton, primaryButton, roundLight, type StepState } from "../ui";
import { ReportBones } from "./bones";
import { AreaField, Loading, StaleNote, card, heading, timeLeft } from "./kit";
import { useOrg } from "./Shell";
import { useStaffPhoto } from "./useStaffPhoto";

const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

export function ReportPage({ id }: { id: string }) {
  const { data, error, reload } = useApi<ReportDetail>(`/manage/reports/${id}`, 10_000);
  if (!data) {
    return error?.code === "not_found" ? (
      <main className="flex-1 px-2 pt-2">
        <h1 className="display mb-6 text-[44px]">We could not find this report</h1>
        <Link href="/dashboard" className={`${primaryButton} w-fit`}>Back to repairs</Link>
      </main>
    ) : <Loading error={error} retry={reload}><ReportBones /></Loading>;
  }
  const { report: r, now } = data;
  const t = timeLeft(r.dueAt, now);
  const photo = r.resolvePhotoUrl ?? r.photoUrl;
  return (
    <main className="flex min-w-0 flex-1 gap-5 max-lg:flex-col max-lg:gap-3">
      <section className="photo-wait relative min-h-[360px] min-w-0 flex-1 overflow-hidden rounded-[40px] bg-primary max-md:rounded-[28px] lg:sticky lg:top-5 lg:h-[calc(100dvh-40px)]">
        {photo ? (
          <Image src={photo} alt={r.resolvePhotoUrl ? "Photo of the repair" : "Photo sent with this report"} fill unoptimized className="object-cover" />
        ) : (
          <p className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-lg font-medium text-on-primary"><Icon name="camera" size={44} stroke={1.2} />Sent without a photo</p>
        )}
        <Link href="/dashboard" aria-label="Back to repairs" className={`${roundLight} absolute top-4 left-4 size-14!`}><Icon name="back" /></Link>
        <span className={`absolute top-4 right-4 flex h-11 items-center rounded-full px-5 text-base font-medium ${!r.isOpen ? "bg-fixed-bg text-fixed" : t.late ? "bg-broken text-white" : "bg-white"}`}>
          {r.isOpen ? t.long : `${r.closeWith === "answer" ? "Answered" : "Fixed"} in ${formatHours(Date.parse(r.resolvedAt!) - Date.parse(r.createdAt))}`}
        </span>
        {r.resolvePhotoUrl && r.photoUrl && (
          <a href={r.photoUrl} target="_blank" rel="noreferrer" className="absolute bottom-4 left-4 block overflow-hidden rounded-3xl border-4 border-white">
            <Image src={r.photoUrl} alt="Photo before the repair" width={120} height={120} unoptimized className="size-[120px] object-cover" />
          </a>
        )}
      </section>

      <section className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="px-2.5 pt-2.5 pb-4">
          <h1 className="display text-[56px] max-xl:text-[44px] max-md:text-[36px]">{r.problemTitle} at {r.asset.name}</h1>
          <p className="mt-3 text-lg leading-[1.45] text-muted max-md:text-base">
            {r.kind === "truck" ? r.asset.routeLabel : `Point ${r.asset.code}`}. Reported {formatHours(Date.parse(now) - Date.parse(r.createdAt))} ago by {people(r.affected)}.
            {r.reopenCount > 0 && ` Opened again ${r.reopenCount === 1 ? "once" : `${r.reopenCount} times`}.`}
          </p>
        </div>
        <StaleNote error={error} />
        {r.isOpen && r.help && r.help.reason !== "unavailable" && <HelpCard r={r} onDone={reload} />}
        {r.isOpen && <Assign r={r} onDone={reload} />}
        {r.answerText && <div className={card}><h2 className={heading}>Answer</h2><p className="mt-2 text-[17px] leading-[1.45]">{r.answerText}</p></div>}
        <Progress data={data} />
        {data.notes.length > 0 && (
          <div className={card}>
            <h2 className={`${heading} mb-4`}>What people wrote</h2>
            <ul className="flex flex-col gap-2">
              {data.notes.map((n, i) => (
                <li key={i} className="rounded-[22px] bg-field px-5 py-3.5">
                  {n.note && <p className="text-[17px] leading-[1.45] break-words">{n.note}</p>}
                  {n.where && <p className="text-[15px] break-words text-muted">Waiting at {n.where}</p>}
                  <p className="text-sm text-muted">{formatWhen(n.at, now)}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
        {r.isOpen && <CloseIt r={r} onDone={reload} />}
      </section>
    </main>
  );
}

function HelpCard({ r, onDone }: { r: StaffReport; onDone: () => Promise<void> }) {
  const { busy, error, run } = useAction();
  const help = r.help!;
  const part = help.reason === "part";
  return (
    <div className="relative overflow-hidden rounded-[36px] bg-primary px-7 pt-7 pb-[22px] text-on-primary max-md:rounded-[28px]">
      <Image src="/images/drops-b.webp" alt="" width={438} height={416} className="absolute top-[22px] right-[26px] h-auto w-[180px] max-md:w-[110px]" />
      <div className="relative">
        <p className="text-[17px] leading-[1.45] font-medium">{help.by ?? "The technician"} {part ? "needs a part" : "needs more help"}</p>
        <p className="mt-[26px] max-w-[calc(100%-150px)] text-4xl leading-[1.1] font-medium tracking-[-0.045em] break-words max-md:text-[28px]">{help.note}</p>
        <p className="mt-2 mb-6 text-base leading-[1.45]">
          {help.partSentAt ? `${r.assigneeName ?? "The technician"} can see that ${part ? "the part" : "help"} is on its way.` : `The ${targetAdjective(r.targetHours)} clock is still running.`}
        </p>
        {!help.partSentAt && r.assigneeId && (
          <button type="button" disabled={busy} aria-busy={busy} onClick={() => run(async () => (await staffApi(`/manage/reports/${r.id}/part-sent`, "POST", {}), await onDone()))}
            className={`${nightButton} h-14! text-base!`}>{part ? "The part is on its way" : "Help is on its way"}</button>
        )}
        {error && <div className="mt-3"><ErrorText>{error}</ErrorText></div>}
      </div>
    </div>
  );
}

function Assign({ r, onDone }: { r: StaffReport; onDone: () => Promise<void> }) {
  const org = useOrg();
  const { data, error: loadError, reload } = useApi<TeamPage>("/manage/team");
  const { busy, doing, error, run } = useAction();
  const team = (data?.team ?? []).filter((t) => t.role === "technician" && t.status === "active");
  const covers = (keys: string[]) => keys.includes(r.areaKey);
  team.sort((a, b) => Number(b.isAvailable) - Number(a.isAvailable) || Number(covers(b.areaKeys)) - Number(covers(a.areaKeys)) || a.openJobs - b.openJobs);
  const areaNames = (keys: string[]) => org.areas.filter((a) => keys.includes(a.key)).map((a) => a.name).join(", ");
  const message = r.assigneeId
    ? "The job is on their phone now."
    : r.help?.reason === "unavailable"
      ? `${r.help.by ?? "The technician"} is not available. Pick someone else.`
      : r.reopenCount > 0
        ? "This one was fixed before and broke again, so you choose who goes."
        : r.needsManager
          ? "Only you can see this one. Give it to someone, or answer it yourself."
          : team.some((t) => covers(t.areaKeys))
            ? "Everyone who covers this area is off today."
            : `Nobody covers ${r.asset.areaName} yet, so pick the closest free person.`;
  return (
    <div className="rounded-[36px] bg-white px-4 pt-[26px] pb-4 max-md:rounded-[28px]">
      <div className="px-3 pb-[18px]">
        <h2 className={heading}>{r.assigneeId ? "Who is going" : "Who should go?"}</h2>
        <p className="mt-1.5 text-base leading-[1.45] text-muted">{message}</p>
      </div>
      {!data && <Loading error={loadError} retry={reload}><Waiting className="space-y-2">{[0, 1, 2].map((i) => <Bone key={i} className="h-20 rounded-[28px]!" />)}</Waiting></Loading>}
      <ul className="flex flex-col gap-2">
        {team.map((t, i) => {
          const on = t.id === r.assigneeId;
          return (
            <li key={t.id} className="flex items-center gap-3.5 rounded-[28px] bg-field p-3 pr-3.5">
              <span className="flex size-14 flex-none items-center justify-center rounded-full bg-white max-sm:hidden"><Icon name="person" size={24} /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-lg leading-tight font-medium tracking-[-0.02em]">{t.name}</span>
                <span className="block truncate text-[15px] leading-[1.45] text-muted">
                  {areaNames(t.areaKeys) || "No area"}, {!t.isAvailable ? "off today" : t.openJobs === 0 ? "free now" : `${t.openJobs} open ${t.openJobs === 1 ? "job" : "jobs"}`}
                </span>
              </span>
              <button type="button" disabled={busy || on} aria-pressed={on} aria-busy={doing === t.id}
                onClick={() => run(async () => (await staffApi(`/manage/reports/${r.id}/assign`, "POST", { assigneeId: t.id }), await onDone()), t.id)}
                className={`flex h-[50px] flex-none items-center gap-2 rounded-full px-[26px] text-base font-medium max-sm:px-5 ${on ? "bg-night text-white" : `cursor-pointer ${i === 0 && !r.assigneeId ? "bg-primary text-on-primary" : "bg-white"}`}`}>
                {on ? "Assigned" : r.assigneeId ? "Give it to them" : "Assign"}
              </button>
            </li>
          );
        })}
      </ul>
      {data && team.length === 0 && <p className="px-3 pb-3 text-base">No technicians yet. <Link href="/dashboard/team" className="font-medium underline underline-offset-3">Invite one</Link></p>}
      {error && <div className="mt-3"><ErrorText>{error}</ErrorText></div>}
    </div>
  );
}

const EVENT: Record<ReportEventView["type"], (who: string | null, answer: boolean) => string> = {
  created: () => "Reported",
  assigned: (who) => `Given to ${who ?? "a technician"}`,
  help: (who) => `${who ?? "The technician"} asked for help`,
  part_sent: () => "Help is on its way",
  resolved: (who, answer) => `${answer ? "Answered" : "Fixed"}${who ? ` by ${who}` : ""}`,
  reopened: () => "Opened again, still broken",
};

function Progress({ data: { events, report: r, now } }: { data: ReportDetail }) {
  const answer = r.closeWith === "answer";
  const rows: { text: string; detail: string; state: StepState }[] = events.map((e, i) => ({
    text: EVENT[e.type](e.who, answer), detail: formatWhen(e.at, now), state: r.isOpen && r.assigneeId && i === events.length - 1 ? "current" : "done",
  }));
  if (r.isOpen) {
    if (!r.assigneeId) rows.push({ text: "Technician assigned", detail: "Waiting for you", state: "todo" });
    rows.push({ text: answer ? "Answered" : "Fixed", detail: answer ? "Needs a written answer" : "Needs a photo of the repair", state: "todo" });
  }
  return (
    <div className={`${card} ${r.isOpen ? "" : "flex-1"}`}>
      <h2 className={`${heading} mb-5`}>Progress</h2>
      <ol>{rows.map((row, i) => <Step key={i} state={row.state} title={row.text} last={i === rows.length - 1}>{row.detail}</Step>)}</ol>
    </div>
  );
}

// Manager khud band kare: phone par kaam hua ho, ya truck ka jawab dena ho
function CloseIt({ r, onDone }: { r: StaffReport; onDone: () => Promise<void> }) {
  const answer = r.closeWith === "answer";
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const photo = useStaffPhoto("/manage/photos");
  const { busy, error, setError, run } = useAction();

  const close = () =>
    run(async () => {
      try {
        const body = answer ? { answerText: text } : { photoId: await photo.id() };
        await staffApi(`/manage/reports/${r.id}/resolve`, "POST", body);
      } catch (e) {
        if (e instanceof SendError && e.code === "photo_gone") photo.forget();
        throw e;
      }
      await onDone();
    });

  if (!open) return <button type="button" onClick={() => setOpen(true)} className={outlineButton}>{answer ? "Write the answer" : "Mark it as fixed myself"}</button>;
  return (
    <div className={`${card} rise flex flex-col gap-3`}>
      <h2 className={heading}>{answer ? "What should people know?" : "Show the repair"}</h2>
      <p className="text-base leading-[1.45] text-muted">Everyone who reported this will see it on their link.</p>
      {answer ? (
        <AreaField label="Answer" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="For example: the truck broke down, a new one comes at 6 pm" className="h-28" />
      ) : (
        <>
          <PhotoInput ref={file} onFile={(f) => photo.choose(f).then(() => setError(""), (e: Error) => setError(e.message))} />
          {photo.photo ? (
            <button type="button" onClick={() => file.current?.click()} className="relative h-56 cursor-pointer overflow-hidden rounded-[28px]">
              <Image src={photo.photo.url} alt="Photo of the repair. Press to change it." fill unoptimized className="object-cover" />
            </button>
          ) : (
            <button type="button" onClick={() => file.current?.click()} disabled={photo.preparing} aria-busy={photo.preparing} className={dashedButton}><Icon name="camera" />Add a photo of the repair</button>
          )}
        </>
      )}
      <ErrorText>{error}</ErrorText>
      <button type="button" disabled={busy || (answer ? !text.trim() : !photo.photo)} aria-busy={busy} onClick={close} className={primaryButton}>{answer ? "Send the answer" : "Mark as fixed"}</button>
    </div>
  );
}
