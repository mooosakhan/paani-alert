"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useRef, useState } from "react";
import { formatTarget, MAX_NOTE, type AssetPage, type PublicOrg, type SentReport } from "@paani/shared";
import { post, saveReport, SendError } from "@/lib/client";
import { DirtyWater } from "./DirtyWater";
import { trackPath } from "./links";
import { MyReportsLink } from "./MyReportsLink";
import { OpenReport } from "./OpenReport";
import { PhotoInput } from "./PhotoInput";
import { ShareButton } from "./ShareButton";
import { TruckReport } from "./TruckReport";
import { ErrorText, Facts, Icon, SampleTag, Screen, Sheet, chip, outlineButton, primaryButton, roundLight } from "./ui";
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
  const photo = usePhoto(org.slug);
  // Pehle se report ho ya pani ganda ho to pehle woh batao
  const first: Step = page.unsafe || page.openReports.length > 0 ? "notice" : "point";
  const [step, setStep] = useState<Step>(first);
  const [problemKey, setProblemKey] = useState<string | null>(null);
  const [note, setNote] = useState("");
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
    return <DirtyWater base={base} asset={asset} unsafe={page.unsafe} onOther={() => go("point")} />;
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

  return (
    <Screen>
      {input}

      {step !== "review" ? (
        <>
          <div className="relative h-[392px] flex-none">
            <Image
              src="/images/station.jpg"
              alt="Row of steel taps on a blue tiled wall"
              fill
              priority
              sizes="480px"
              className="object-cover object-[74%_50%]"
            />
            <div className="absolute inset-x-[18px] top-5 flex justify-end">
              <ShareButton title={asset.name} className={`${roundLight} cursor-pointer`} />
            </div>
          </div>
          <Sheet>
            <div>
              <h1 className="text-[30px] leading-[1.12] font-semibold tracking-[-0.025em]">{asset.name}</h1>
              <p className="mt-1.5 text-base leading-[1.45] text-muted">
                {asset.areaName}. Point {asset.code}
              </p>
              {asset.isSample && (
                <div className="mt-3">
                  <SampleTag />
                </div>
              )}
            </div>
            <Facts
              items={[
                [
                  page.lastRepairHours === null
                    ? "No repairs yet"
                    : `${page.lastRepairHours} ${page.lastRepairHours === 1 ? "hour" : "hours"}`,
                  "Last repair took",
                ],
                [formatTarget(usual), "Our repair target"],
              ]}
            />
            <p className="text-[17px] leading-normal">
              See a leak, a dry tap or dirty water? Take one photo and we will find the right technician.
            </p>
            <ErrorText>{error}</ErrorText>
            <div className="mt-auto flex flex-col gap-2.5">
              <button
                type="button"
                onClick={takePhoto}
                disabled={busy}
                className={`${primaryButton} h-[60px] text-lg`}
              >
                <Icon name="camera" />
                {photo.preparing ? "Getting your photo ready..." : "Take a photo"}
              </button>
              <button
                type="button"
                onClick={() => go("review")}
                disabled={busy}
                className={`${outlineButton} h-[52px] text-base`}
              >
                Report without a photo
              </button>
              <MyReportsLink org={org.slug} base={base} />
            </div>
          </Sheet>
        </>
      ) : (
        <>
          <div className="relative h-[316px] flex-none bg-mist">
            {photo.photo ? (
              <Image src={photo.photo.url} alt="Your photo" fill unoptimized className="object-cover object-[50%_40%]" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 pb-7">
                <p className="text-base text-muted">A photo helps us bring the right parts.</p>
                <button
                  type="button"
                  onClick={takePhoto}
                  disabled={busy}
                  className={`${outlineButton} h-[50px] text-base`}
                >
                  <Icon name="camera" />
                  {photo.preparing ? "Getting it ready..." : "Add a photo"}
                </button>
              </div>
            )}
            <div className="absolute inset-x-[18px] top-5 flex justify-between">
              <button
                type="button"
                onClick={() => window.history.back()}
                disabled={busy}
                aria-label="Back"
                className={`${roundLight} cursor-pointer`}
              >
                <Icon name="back" />
              </button>
              {photo.photo && (
                <button
                  type="button"
                  onClick={takePhoto}
                  disabled={busy}
                  aria-label="Retake photo"
                  className={`${roundLight} cursor-pointer`}
                >
                  <Icon name="camera" />
                </button>
              )}
            </div>
          </div>
          <Sheet>
            <div>
              <h1 className="text-[28px] leading-[1.12] font-semibold tracking-[-0.025em]">What is wrong?</h1>
              <p className="mt-2 text-base leading-[1.45] text-muted">Choose the closest one for {asset.name}.</p>
            </div>
            <div role="group" aria-label="What is wrong?" className="flex flex-wrap gap-[9px]">
              {problems.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  aria-pressed={problemKey === p.key}
                  onClick={() => pickProblem(p.key)}
                  className={chip(problemKey === p.key)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div>
              <label htmlFor="note" className="mb-2 block text-[15px] font-semibold">
                Anything else? (optional)
              </label>
              <textarea
                id="note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={MAX_NOTE}
                placeholder="For example: leaking since this morning"
                className="block h-[84px] w-full resize-none rounded-button border border-[#C3CCE2] px-[15px] py-[13px] text-base leading-[1.4]"
              />
            </div>
            <ErrorText>{error}</ErrorText>
            <button
              type="button"
              onClick={() => send()}
              disabled={busy}
              className={`${primaryButton} mt-auto h-[60px] flex-none text-lg`}
            >
              {sending ? "Sending..." : "Send report"}
            </button>
          </Sheet>
        </>
      )}
    </Screen>
  );
}
