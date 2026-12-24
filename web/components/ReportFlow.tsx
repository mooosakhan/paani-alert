"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useRef, useState, type ChangeEvent } from "react";
import { compressPhoto } from "@/lib/compress";
import { FAULTS, type FaultId } from "@/lib/faults";
import { MAX_NOTE } from "@/lib/limits";
import type { Point } from "@/lib/points";
import { ShareButton } from "./ShareButton";
import { Icon, SampleTag, Screen, Sheet, outlineButton, primaryButton, roundLight } from "./ui";

type Photo = { blob: Blob; url: string };

export function ReportFlow({ point }: { point: Point }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<"point" | "review">("point");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [fault, setFault] = useState<FaultId | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"photo" | "send" | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Phone ka back button review se point par laye, page se bahar nahi.
  useEffect(() => {
    const onPop = () => setStep(window.location.hash === "#review" ? "review" : "point");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function openReview() {
    setError(null);
    if (step === "review") return;
    window.history.pushState(null, "", "#review");
    setStep("review");
    window.scrollTo(0, 0);
  }

  async function onPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy("photo");
    setError(null);
    try {
      const blob = await compressPhoto(file);
      if (photo) URL.revokeObjectURL(photo.url);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
      openReview();
    } catch {
      setError("This photo could not be opened. Take another one, or report without a photo.");
    } finally {
      setBusy(null);
    }
  }

  async function send() {
    if (!fault) {
      setError("Choose what is wrong first.");
      return;
    }
    setBusy("send");
    setError(null);
    const form = new FormData();
    form.set("code", point.code);
    form.set("fault", fault);
    form.set("note", note);
    if (photo) form.set("photo", photo.blob, "photo.jpg");
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(45_000),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.token) {
        setError(body?.error ?? "We could not send your report. Please try again.");
        setBusy(null);
        return;
      }
      startTransition(() => {
        router.replace(`/t/${body.token}`);
        // Wapas aane par form khali mile, warna wahi report dobara chali jayegi.
        setStep("point");
        setPhoto(null);
        setFault(null);
        setNote("");
        setBusy(null);
      });
    } catch {
      setError("No connection. Your report is still here, so try again.");
      setBusy(null);
    }
  }

  const takePhoto = () => fileInput.current?.click();
  const errorText = error && (
    <p role="alert" className="rounded-button bg-broken-bg px-4 py-3 text-[15px] leading-snug font-medium text-broken">
      {error}
    </p>
  );

  return (
    <Screen>
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={onPhoto}
        className="hidden"
        aria-label="Photo of the tap"
      />

      {step === "point" ? (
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
            <div className="absolute inset-x-[18px] top-5 flex justify-between">
              <Link href="/" aria-label="Back" className={roundLight}>
                <Icon name="back" />
              </Link>
              <ShareButton title={point.name} className={`${roundLight} cursor-pointer`} />
            </div>
          </div>
          <Sheet>
            <div>
              <h1 className="text-[30px] leading-[1.12] font-semibold tracking-[-0.025em]">{point.name}</h1>
              <p className="mt-1.5 text-base leading-[1.45] text-muted">
                {point.area}, Karachi. Point {point.code}
              </p>
              {point.isSample && (
                <div className="mt-3">
                  <SampleTag />
                </div>
              )}
            </div>
            <dl className="grid grid-cols-2 border-y border-line">
              <div className="flex flex-col-reverse justify-end py-4">
                <dt className="text-sm leading-[1.45] text-muted">Last repair took</dt>
                <dd className="text-[22px] leading-[1.12] font-semibold tracking-[-0.02em]">
                  {point.lastRepairHours === null
                    ? "No repairs yet"
                    : `${point.lastRepairHours} ${point.lastRepairHours === 1 ? "hour" : "hours"}`}
                </dd>
              </div>
              <div className="flex flex-col-reverse justify-end border-l border-line py-4 pl-5">
                <dt className="text-sm leading-[1.45] text-muted">Our repair target</dt>
                <dd className="text-[22px] leading-[1.12] font-semibold tracking-[-0.02em]">3 days</dd>
              </div>
            </dl>
            <p className="text-[17px] leading-normal">
              See a leak, a dry tap or dirty water? Take one photo and we will find the right technician.
            </p>
            {errorText}
            <div className="mt-auto flex flex-col gap-2.5">
              <button
                type="button"
                onClick={takePhoto}
                disabled={busy !== null}
                className={`${primaryButton} h-[60px] text-lg`}
              >
                <Icon name="camera" />
                {busy === "photo" ? "Getting your photo ready..." : "Take a photo"}
              </button>
              <button
                type="button"
                onClick={openReview}
                disabled={busy !== null}
                className={`${outlineButton} h-[52px] text-base`}
              >
                Report without a photo
              </button>
            </div>
          </Sheet>
        </>
      ) : (
        <>
          <div className="relative h-[316px] flex-none bg-mist">
            {photo ? (
              <Image src={photo.url} alt="Your photo" fill unoptimized className="object-cover object-[50%_40%]" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 pb-7">
                <p className="text-base text-muted">A photo helps us bring the right parts.</p>
                <button
                  type="button"
                  onClick={takePhoto}
                  disabled={busy !== null}
                  className={`${outlineButton} h-[50px] text-base`}
                >
                  <Icon name="camera" />
                  {busy === "photo" ? "Getting it ready..." : "Add a photo"}
                </button>
              </div>
            )}
            <div className="absolute inset-x-[18px] top-5 flex justify-between">
              <button
                type="button"
                onClick={() => window.history.back()}
                disabled={busy !== null}
                aria-label="Back"
                className={`${roundLight} cursor-pointer`}
              >
                <Icon name="back" />
              </button>
              {photo && (
                <button
                  type="button"
                  onClick={takePhoto}
                  disabled={busy !== null}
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
              <p className="mt-2 text-base leading-[1.45] text-muted">Choose the closest one for {point.name}.</p>
            </div>
            <div role="group" aria-label="What is wrong?" className="flex flex-wrap gap-[9px]">
              {FAULTS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={fault === f.id}
                  onClick={() => {
                    setFault(f.id);
                    setError(null);
                  }}
                  className={`h-[46px] cursor-pointer rounded-full border px-[17px] text-base font-semibold ${
                    fault === f.id ? "border-primary bg-primary text-white" : "border-[#C3CCE2] bg-white"
                  }`}
                >
                  {f.label}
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
            {errorText}
            <button
              type="button"
              onClick={send}
              disabled={busy !== null}
              className={`${primaryButton} mt-auto h-[60px] flex-none text-lg`}
            >
              {busy === "send" ? "Sending..." : "Send report"}
            </button>
          </Sheet>
        </>
      )}
    </Screen>
  );
}
