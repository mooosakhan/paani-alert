"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { formatHours, targetAdjective, type HelpReason, type StaffReport, type TechHome } from "@paani/shared";
import { SendError } from "@/lib/client";
import { staffApi, useAction, useApi } from "@/lib/staff";
import { PhotoInput } from "../PhotoInput";
import { Spinner } from "../Loader";
import { Actions, Cloud, ErrorText, Icon, Logo, TimeTicks, TopBar, outlineButton, primaryButton, roundLight, roundNight } from "../ui";
import { JobBones, JobsBones } from "./bones";
import { AreaField, Loading, StaleNote, timeLeft } from "./kit";
import { useSignOut, useStaff } from "./Shell";
import { useStaffPhoto } from "./useStaffPhoto";

const Frame = ({ children }: { children: ReactNode }) => <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col">{children}</main>;

function hello() {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
  return hour >= 4 && hour < 12 ? "Good morning" : hour >= 12 && hour < 17 ? "Good afternoon" : "Good evening";
}

export function TechJobs() {
  const { me } = useStaff();
  const { signOut, leaving } = useSignOut();
  if (me.status === "pending") {
    return (
      <Frame>
        <div className="relative mx-3 mt-3 h-[432px] flex-none overflow-hidden rounded-[36px] bg-primary text-on-primary">
          <Cloud className="-bottom-10 -left-[84px] w-[246px]" />
          <Cloud className="top-[60px] -right-[92px] w-[220px]" />
          <div className="relative flex justify-center pt-6"><Logo /></div>
          <Image src="/images/clay-clock.webp" alt="" width={640} height={640} priority className="absolute top-[78px] left-1/2 h-auto w-[306px] -translate-x-1/2" />
        </div>
        <div className="flex flex-1 flex-col px-4 pt-7 pb-[18px]">
          <h1 className="display text-center text-[32px]">Your manager is checking your details</h1>
          <p className="mx-auto mt-3 max-w-[310px] text-center text-base leading-[1.45] text-muted">{me.org!.name} has your request. Your jobs appear here by themselves once you are approved.</p>
          <Actions><button type="button" disabled={leaving} aria-busy={leaving} onClick={signOut} className={outlineButton}>Sign out</button></Actions>
        </div>
      </Frame>
    );
  }
  return <Jobs />;
}

function Jobs() {
  const { signOut, leaving } = useSignOut();
  const { data, error, reload, waited } = useApi<TechHome>("/tech/jobs", 15_000);
  const { busy, error: failed, run } = useAction();
  if (!data) return <Frame><Loading error={error} retry={reload}><JobsBones /></Loading></Frame>;
  const { jobs, done, now, isAvailable } = data;
  const [first, ...rest] = jobs;
  const n = jobs.length;
  const truck = first?.kind === "truck";
  const today = jobs.filter((j) => Date.parse(j.dueAt) - Date.parse(now) < 24 * 3_600_000).length;
  const thing = truck ? "report" : "tap";
  const word = (k: number) => `${k === 1 ? "One" : k} ${thing}${k === 1 ? "" : "s"}`;
  return (
    <Frame>
      <header className="flex items-start justify-between gap-3 px-[18px] pt-6 pb-[18px]">
        <div>
          <p className="text-base leading-[1.45] text-muted">{hello()}</p>
          <h1 className="display mt-1.5 text-[40px]">
            {n === 0 ? <>Nothing to fix<br />right now</> : <>{word(today || n)}<br />to {truck ? "answer" : "fix"}{today ? " today" : ""}</>}
          </h1>
        </div>
        <button type="button" aria-pressed={isAvailable} disabled={busy} aria-busy={busy} onClick={() => run(async () => (await staffApi("/tech/availability", "PATCH", { isAvailable: !isAvailable }), await reload()))}
          className={`loose h-[46px] flex-none cursor-pointer rounded-full transition-colors px-[18px] text-[15px] font-medium ${isAvailable ? "bg-night text-white" : "bg-white"}`}>
          {isAvailable ? "Available" : "Off today"}
        </button>
      </header>
      <div className={`flex flex-col gap-2 px-3 ${waited ? "stagger" : ""}`}>
        <StaleNote error={error} />
        <ErrorText>{failed}</ErrorText>
        {!isAvailable && <p className="px-1.5 pb-1 text-[15px] text-muted">New jobs go to someone else until you are available again.</p>}
        {first && <BigJob job={first} now={now} />}
        {rest.map((j) => <SmallJob key={j.id} job={j} now={now} />)}
        {n === 0 && isAvailable && <p className="rounded-[28px] bg-white p-5 text-base leading-[1.45]">New jobs from your areas show here by themselves.</p>}
      </div>
      {done.length > 0 && (
        <>
          <h2 className="px-[18px] pt-[22px] pb-3 text-xl leading-tight font-medium tracking-[-0.025em]">Done in 30 days</h2>
          <ul className="mx-3 flex flex-col gap-2">
            {done.map((j) => (
              <li key={j.id} className="flex items-center gap-3.5 rounded-[28px] bg-white p-3">
                <Thumb job={j} size={60} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[17px] leading-tight font-medium tracking-[-0.015em]">{j.problemTitle}</span>
                  <span className="block truncate text-sm leading-[1.45] text-muted">{j.asset.name}, in {formatHours(Date.parse(j.resolvedAt!) - Date.parse(j.createdAt))}</span>
                </span>
                <span className="flex size-8 flex-none items-center justify-center rounded-full bg-night text-white"><Icon name="check" size={18} stroke={2.2} /></span>
              </li>
            ))}
          </ul>
        </>
      )}
      <button type="button" disabled={leaving} aria-busy={leaving} onClick={signOut} className="loose mx-auto mt-auto h-16 cursor-pointer px-6 text-base font-medium text-muted">Sign out</button>
    </Frame>
  );
}

function Thumb({ job, size }: { job: StaffReport; size: number }) {
  const src = job.resolvePhotoUrl ?? job.photoUrl;
  return (
    <span style={{ width: size, height: size }} className="relative flex flex-none items-center justify-center overflow-hidden rounded-[20px] bg-tint photo-wait">
      {src ? <Image src={src} alt="" fill unoptimized className="object-cover" /> : <Icon name={job.kind === "truck" ? "truck" : "camera"} size={size * 0.44} />}
    </span>
  );
}

function BigJob({ job, now }: { job: StaffReport; now: string }) {
  const t = timeLeft(job.dueAt, now);
  return (
    <Link href={`/tech/jobs/${job.id}`} className="block rounded-[34px] bg-white px-2.5 pt-2.5 pb-4">
      <span className="relative flex h-[296px] items-center justify-center overflow-hidden rounded-[26px] bg-primary text-on-primary">
        {job.photoUrl ? <Image src={job.photoUrl} alt="Photo sent with the report" fill unoptimized priority className="object-cover object-[50%_40%]" /> : <Icon name={job.kind === "truck" ? "truck" : "camera"} size={84} stroke={1.1} />}
        <span className={`absolute top-3 left-3 flex h-[34px] items-center rounded-full px-3.5 text-sm font-medium ${t.late ? "bg-broken text-white" : "bg-white text-ink"}`}>{t.long}</span>
      </span>
      <span className="flex items-center gap-3 px-2 pt-[18px]">
        <span className="min-w-0 flex-1">
          <span className="block truncate pb-1 -mb-1 text-[25px] leading-[1.1] font-medium tracking-[-0.035em]">{job.problemTitle}</span>
          <span className="mt-1 block truncate text-base leading-[1.45] text-muted">{job.asset.name}</span>
        </span>
        <span className="flex size-[54px] flex-none items-center justify-center rounded-full bg-primary text-on-primary"><Icon name="arrow" size={24} /></span>
      </span>
      <span className="block px-2 pt-[18px]"><TimeTicks createdAt={job.createdAt} dueAt={job.dueAt} now={now} count={48} height={22} /></span>
    </Link>
  );
}

function SmallJob({ job, now }: { job: StaffReport; now: string }) {
  const t = timeLeft(job.dueAt, now);
  return (
    <Link href={`/tech/jobs/${job.id}`} className="block rounded-[28px] bg-white p-3">
      <span className="flex items-center gap-3.5">
        <Thumb job={job} size={66} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-lg leading-tight font-medium tracking-[-0.02em]">{job.problemTitle}</span>
          <span className="block truncate text-[15px] leading-[1.45] text-muted">{job.asset.name}</span>
        </span>
        <span className={`flex h-7 flex-none items-center rounded-full px-[11px] text-[13px] font-medium ${t.late ? "bg-broken-bg text-broken" : "bg-field"}`}>{t.long}</span>
      </span>
      <span className="block px-1.5 pt-3.5 pb-1.5"><TimeTicks createdAt={job.createdAt} dueAt={job.dueAt} now={now} count={48} /></span>
    </Link>
  );
}

const Note = ({ title, text }: { title: string; text: string }) => (
  <div className="flex flex-1 flex-col px-4 pt-6 pb-[18px]">
    <div className="px-1.5"><h1 className="display text-[34px]">{title}</h1><p className="mt-2.5 text-base leading-[1.45] text-muted">{text}</p></div>
    <Actions><Link href="/tech" className={primaryButton}>See my jobs</Link></Actions>
  </div>
);

export function TechJob({ id }: { id: string }) {
  const { data, error, reload } = useApi<{ now: string; job: StaffReport }>(`/tech/jobs/${id}`, 30_000);
  const [stuck, setStuck] = useState(false);
  if (!data || error?.code === "not_found") {
    return (
      <Frame>
        {error?.code === "not_found" ? (
          <Note title="This job is not yours now" text="The manager gave it to someone else." />
        ) : <Loading error={error} retry={reload}><JobBones /></Loading>}
      </Frame>
    );
  }
  if (stuck) return <CantFix job={data.job} now={data.now} onBack={() => setStuck(false)} onDone={reload} />;
  return <Job job={data.job} now={data.now} stale={error} onStuck={() => setStuck(true)} />;
}

function Job({ job, now, stale, onStuck }: { job: StaffReport; now: string; stale?: SendError; onStuck: () => void }) {
  const answer = job.closeWith === "answer";
  const [text, setText] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const photo = useStaffPhoto("/tech/photos");
  const { busy, error, setError, run, go } = useAction();
  const t = timeLeft(job.dueAt, now);
  const { lat, lng } = job.asset;
  const tile = "relative flex h-[300px] flex-col items-center justify-center overflow-hidden rounded-[28px]";
  const label = "absolute top-2.5 left-2.5 flex h-8 items-center rounded-full bg-white px-3.5 text-[13px] font-medium text-ink";

  const finish = () =>
    run(async () => {
      try {
        await staffApi(`/tech/jobs/${job.id}/resolve`, "POST", answer ? { answerText: text } : { photoId: await photo.id() });
      } catch (e) {
        if (e instanceof SendError && e.code === "photo_gone") photo.forget();
        throw e;
      }
      go("/tech");
    });

  if (!job.isOpen) return <Frame><Note title="This job is done" text={`${job.problemTitle}, ${job.asset.name}`} /></Frame>;
  return (
    <Frame>
      <TopBar
        left={<Link href="/tech" aria-label="Back" className={roundLight}><Icon name="back" /></Link>}
        right={<span className={`flex h-[34px] items-center rounded-full px-3.5 text-sm font-medium ${t.late ? "bg-broken text-white" : "bg-white"}`}>{t.long}</span>}
      />
      <div className="flex flex-1 flex-col px-3 pt-5 pb-[18px]">
        <div className="px-2 pb-[18px]">
          <h1 className="display text-[38px]">{job.problemTitle}</h1>
          <p className="mt-1 text-[17px] leading-[1.45] text-muted">{job.asset.name}{job.asset.routeLabel && `, ${job.asset.routeLabel}`}</p>
        </div>
        <StaleNote error={stale} />
        {job.help && (
          <p className={`mb-2 rounded-[22px] px-5 py-3.5 text-[15px] leading-snug font-medium ${job.help.partSentAt ? "bg-fixed-bg text-fixed" : "bg-repair-bg text-repair-text"}`}>
            {job.help.partSentAt ? `${job.help.note}: on its way` : `You asked for: ${job.help.note}. The manager can see it.`}
          </p>
        )}
        {answer ? (
          <>
            {job.photoUrl && <div className={`${tile} mb-2 flex-none`}><Image src={job.photoUrl} alt="Photo sent with the report" fill unoptimized className="object-cover" /></div>}
            <div className="rounded-[28px] bg-white px-3 pt-[18px] pb-3">
              <AreaField label="What should people know?" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="For example: a new truck comes at 6 pm" className="h-32" />
            </div>
          </>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <div className={`${tile} bg-tint2`}>
              {job.photoUrl ? <Image src={job.photoUrl} alt="Before the repair" fill unoptimized className="object-cover object-[44%_40%]" /> : <span className="px-4 text-center text-base font-medium">Sent without a photo</span>}
              <span className={label}>Before</span>
            </div>
            <PhotoInput ref={file} onFile={(f) => photo.choose(f).then(() => setError(""), (e: Error) => setError(e.message))} />
            <button type="button" onClick={() => file.current?.click()} disabled={photo.preparing} className={`${tile} cursor-pointer ${photo.photo ? "" : "gap-3.5 border-[1.5px] border-dashed border-dash bg-white px-[18px] text-base leading-[1.3] font-medium"}`}>
              {photo.photo ? (
                <>
                  <Image src={photo.photo.url} alt="After the repair. Press to change it." fill unoptimized className="object-cover object-[44%_40%]" />
                  <span className={label}>After</span>
                </>
              ) : (
                <>
                  <span className="flex size-[60px] items-center justify-center rounded-full bg-primary text-on-primary">{photo.preparing ? <Spinner /> : <Icon name="camera" size={26} />}</span>
                  {photo.preparing ? "Getting it ready..." : "Add a photo of the repair"}
                </>
              )}
            </button>
          </div>
        )}
        {lat !== null && (
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`} target="_blank" rel="noreferrer" className="mt-2 flex items-center justify-between rounded-[26px] bg-white py-2.5 pr-2.5 pl-5 text-[17px] font-medium">
            Directions
            <span className={`${roundNight} size-12!`}><Icon name="directions" size={20} /></span>
          </a>
        )}
        <Actions>
          <ErrorText>{error}</ErrorText>
          <button type="button" onClick={onStuck} className={outlineButton}>I can&apos;t {answer ? "answer" : "fix"} this now</button>
          <button type="button" disabled={busy || (answer ? !text.trim() : !photo.photo)} aria-busy={busy} onClick={finish} className={primaryButton}>
            {!answer && photo.photo && <Icon name="check" size={21} />}
            {busy ? "Sending..." : answer ? "Send the answer" : "Mark as fixed"}
          </button>
        </Actions>
      </div>
    </Frame>
  );
}

const WHY: [HelpReason, string, string][] = [
  ["part", "I need a part", "The job stays with you."],
  ["unavailable", "I am not available", "The manager gives it to someone else."],
  ["bigger", "It needs a bigger repair", "The manager sends more help."],
];

function CantFix({ job, now, onBack, onDone }: { job: StaffReport; now: string; onBack: () => void; onDone: () => Promise<void> }) {
  const [reason, setReason] = useState<HelpReason>("part");
  const [note, setNote] = useState("");
  const { busy, error, run, go } = useAction();
  const send = () =>
    run(async () => {
      await staffApi(`/tech/jobs/${job.id}/help`, "POST", { reason, note });
      if (reason === "unavailable") return go("/tech");
      await onDone();
      onBack();
    });
  return (
    <Frame>
      <TopBar left={<button type="button" onClick={onBack} aria-label="Back" className={roundLight}><Icon name="back" /></button>} />
      <div className="flex flex-1 flex-col px-3 pt-5 pb-[18px]">
        <div className="px-2 pb-[18px]">
          <h1 className="display text-4xl">What is stopping you?</h1>
          <p className="mt-2 text-base leading-[1.45] text-muted">{job.problemTitle}, {job.asset.name}. {timeLeft(job.dueAt, now).long}.</p>
        </div>
        <div role="radiogroup" aria-label="Reason" className="flex flex-col gap-2">
          {WHY.map(([key, title, text]) => (
            <button key={key} type="button" role="radio" aria-checked={reason === key} onClick={() => setReason(key)} className={`flex cursor-pointer items-center gap-3.5 rounded-[26px] border-2 bg-white px-[18px] py-4 text-left ${reason === key ? "border-night" : "border-white"}`}>
              <span className="flex-1"><span className="block text-[17px] leading-[1.3] font-medium">{title}</span><span className="block text-[15px] leading-[1.4] text-muted">{text}</span></span>
              <span className={`size-[26px] flex-none rounded-full ${reason === key ? "border-8 border-night" : "border-2 border-dot"}`} />
            </button>
          ))}
        </div>
        <div className="mt-2 rounded-[28px] bg-white px-3 pt-[18px] pb-3">
          <AreaField label={reason === "unavailable" ? "Anything they should know? (optional)" : "Which part, or what happened?"} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: half-inch tap washer" />
        </div>
        <p className="px-2 pt-3 text-sm leading-[1.45] text-muted">The {targetAdjective(job.targetHours)} clock keeps running, so tell the manager early.</p>
        <Actions>
          <ErrorText>{error}</ErrorText>
          <button type="button" disabled={busy || (reason !== "unavailable" && !note.trim())} aria-busy={busy} onClick={send} className={primaryButton}>Tell the manager</button>
        </Actions>
      </div>
    </Frame>
  );
}
