"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useRef, useState } from "react";
import { formatTarget, MAX_NOTE, type AssetPage, type PublicOrg, type SentReport } from "@paani/shared";
import { post, saveReport, SendError } from "@/lib/client";
import { DirtyWater } from "./DirtyWater";
import { trackPath } from "./links";
import { Spinner } from "./Loader";
import { MoreLinks } from "./MyReportsLink";
import { OpenReport } from "./OpenReport";
import { PhotoInput } from "./PhotoInput";
import { ShareButton } from "./ShareButton";
import { TruckReport } from "./TruckReport";
import { textArea } from "./staff/kit";
import { Actions, Body, ErrorText, Facts, Icon, PhotoBox, PhotoButtons, Screen, Sheet, chip, outlineButton, primaryButton, roundLight } from "./ui";
import { usePhoto } from "./usePhoto";

type Step = "notice" | "point" | "review";
const stepFromHash = (first: Step): Step => {
  const hash = window.location.hash;
  return hash === "#review" ? "review" : hash === "#point" ? "point" : first;
};

export function ReportFlow({ org, base, page }: { org: PublicOrg; base: string; page: AssetPage }) {
  const { asset, problems } = page;
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  // Pehle se report ho ya pani ganda ho to pehle woh batao
  const first: Step = page.unsafe || page.openReports.length > 0 ? "notice" : "point";
  const [step, setStep] = useState<Step>(first);
  const [problemKey, setProblemKey] = useState<string | null>(null);
  const [suggested, setSuggested] = useState<string | null>(null);
  const [note, setNote] = useState("");
  // AI ka mashwara sirf tab lagta hai jab bande ne khud na chuna ho
  const photo = usePhoto(org.slug, asset.code, (key) => {
    if (!problems.some((p) => p.key === key)) return;
    setSuggested(key);
    setProblemKey((mine) => mine ?? key);
  });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = sending || photo.preparing;

  // Phone ka back button pichli screen par laye, page se bahar nahi.
  useEffect(() => {
    const onPop = () => setStep(stepFromHash(first));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [first]);

  function go(to: Step) {
    setError(null);
    if (step === to) return;
    window.history.pushState(null, "", `#${to}`);
    setStep(to);
    window.scrollTo(0, 0);
  }

  async function onPhoto(file: File) {
    setError(null);
    try {
      await photo.choose(file);
      if (asset.kind === "water_point") go("review");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function run(send: () => Promise<SentReport>) {
    setSending(true);
    setError(null);
    try {
      const { token } = await send();
      saveReport(org.slug, token);
      startTransition(() => {
        router.replace(trackPath(base, token));
        // Wapas aane par form khali mile, warna wahi report dobara chali jayegi.
        setStep(first);
        photo.clear();
        setProblemKey(null);
        setSuggested(null);
        setNote("");
        setSending(false);
      });
    } catch (e) {
      if (e instanceof SendError && e.code === "photo_gone") photo.forgetUpload();
      // Report abhi abhi band hui: page taza karo, warna "I have this problem too" baar baar fail hoga
      if (e instanceof SendError && e.code === "already_closed") router.refresh();
      setError(e instanceof SendError ? e.message : "We could not send your report. Please try again.");
      setSending(false);
    }
  }

  const send = (where?: string) => {
    if (!problemKey) return setError("Choose what is wrong first.");
    void run(async () =>
      post<SentReport>(`/orgs/${org.slug}/reports`, {
        code: asset.code,
        problemKey,
        photoId: await photo.id(),
        note: note || undefined,
        where: where || undefined,
      }),
    );
  };
  const pickProblem = (key: string) => {
    setProblemKey(key);
    setError(null);
  };
  const takePhoto = () => fileInput.current?.click();
  const input = <PhotoInput ref={fileInput} onFile={onPhoto} />;

  if (asset.kind === "truck") {
    return (
      <>
        {input}
        <TruckReport
          org={org}
          base={base}
          page={page}
          problemKey={problemKey}
          onPick={pickProblem}
          photoUrl={photo.photo?.url ?? null}
          onPhoto={takePhoto}
          busy={busy}
          sending={sending}
          error={error}
          onSend={send}
        />
      </>
    );
  }
  if (step === "notice" && page.unsafe) {
    return <DirtyWater base={base} map={org.features.includes("publicMap")} asset={asset} unsafe={page.unsafe} onOther={() => go("point")} />;
  }
  if (step === "notice" && page.openReports.length > 0) {
    const report = page.openReports[0];
    return (
      <OpenReport
        asset={asset}
        report={report}
        now={page.now}
        busy={busy}
        error={error}
        onMeToo={() => run(() => post<SentReport>(`/orgs/${org.slug}/reports/${report.id}/me-too`, {}))}
        onOther={() => go("point")}
      />
    );
  }

  // Aam masle ka target: jo sab se zyada maslon par ho
  const hours = problems.map((p) => p.targetHours);
  const usual = [...hours].sort((a, b) => hours.filter((h) => h === b).length - hours.filter((h) => h === a).length)[0] ?? 72;

  const pickedTitle = problems.find((p) => p.key === suggested)?.title.toLowerCase();
  return (
    <Screen split>
      {input}

      {step !== "review" ? (
        <>
          <PhotoBox className="h-[330px]">
            <Image src="/images/station.jpg" alt="Row of steel taps on a blue tiled wall" fill priority sizes="(min-width: 1024px) 560px, 480px" className="object-cover object-[74%_50%]" />
            <PhotoButtons>
              <Link href={base} aria-label="Back" className={roundLight}><Icon name="back" /></Link>
              <ShareButton title={asset.name} />
            </PhotoButtons>
          </PhotoBox>
          <Body>
            <div className="px-1.5">
              <h1 className="display text-[34px]">{asset.name}</h1>
              <p className="mt-1.5 text-base leading-[1.45] text-muted">{asset.areaName}. Point {asset.code}</p>
            </div>
            <div className="mt-[18px] mb-4">
              <Facts
                items={[
                  [page.lastRepairHours === null ? "No repairs yet" : `${page.lastRepairHours} ${page.lastRepairHours === 1 ? "hour" : "hours"}`, "Last repair took"],
                  [formatTarget(usual), "Our repair target"],
                ]}
              />
            </div>
            <p className="px-1.5 text-base leading-[1.45]">See a leak, a dry tap or dirty water? Take one photo and we will find the right technician.</p>
            <Actions>
              <ErrorText>{error}</ErrorText>
              <button type="button" onClick={takePhoto} disabled={busy} aria-busy={photo.preparing} className={primaryButton}>
                <Icon name="camera" size={21} />
                {photo.preparing ? "Getting your photo ready..." : "Take a photo"}
              </button>
              <button type="button" onClick={() => go("review")} disabled={busy} className={outlineButton}>Report without a photo</button>
              <MoreLinks org={org} base={base} kind={asset.kind} />
            </Actions>
          </Body>
        </>
      ) : (
        <>
          <PhotoBox className={`h-[246px] ${photo.photo ? "" : "bg-none!"}`}>
            {photo.photo ? (
              <Image src={photo.photo.url} alt="Your photo" fill unoptimized className="object-cover object-[50%_34%]" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3.5 px-6 pt-10">
                <p className="text-center text-base">A photo helps us bring the right parts.</p>
                <button type="button" onClick={takePhoto} disabled={busy} aria-busy={photo.preparing} className="flex h-12 cursor-pointer items-center gap-2.5 rounded-full bg-white px-5 text-[15px] font-medium">
                  <Icon name="camera" size={20} />
                  {photo.preparing ? "Getting it ready..." : "Add a photo"}
                </button>
              </div>
            )}
            <PhotoButtons>
              <button type="button" onClick={() => window.history.back()} disabled={busy} aria-label="Back" className={roundLight}><Icon name="back" /></button>
              {photo.photo && (
                <button type="button" onClick={takePhoto} disabled={busy} aria-busy={photo.preparing} aria-label="Retake photo" className={roundLight}><Icon name="camera" /></button>
              )}
            </PhotoButtons>
          </PhotoBox>
          <Sheet>
            <div className="px-1.5 pb-[18px]">
              <h1 className="display text-[30px]">{pickedTitle ? `Looks like: ${pickedTitle}` : "What is wrong?"}</h1>
              <p role="status" className="mt-2 text-base leading-[1.45] text-muted">
                {pickedTitle ? "We chose this from your photo. Change it below if we got it wrong." : photo.reading ? <span className="flex items-center gap-2.5"><Spinner className="text-primary" />Looking at your photo. You can also choose it yourself.</span> : `Choose the closest one for ${asset.name}.`}
              </p>
            </div>
            <div role="group" aria-label="What is wrong?" className="flex flex-wrap gap-2">
              {problems.map((p) => (
                <button key={p.key} type="button" aria-pressed={problemKey === p.key} onClick={() => pickProblem(p.key)} className={chip(problemKey === p.key)}>{p.label}</button>
              ))}
            </div>
            <label className="mt-[18px] flex flex-col gap-[7px]">
              <span className="pl-1 text-sm leading-[1.3] font-medium">Anything else? (optional)</span>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={MAX_NOTE} placeholder="For example: leaking since this morning" className={`${textArea} h-[74px]`} />
            </label>
            <Actions>
              <ErrorText>{error}</ErrorText>
              <button type="button" onClick={() => send()} disabled={busy} aria-busy={sending} className={primaryButton}>{sending ? "Sending..." : "Send report"}</button>
            </Actions>
          </Sheet>
        </>
      )}
    </Screen>
  );
}
