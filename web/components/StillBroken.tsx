"use client";

import { type SentReport, type StillBrokenReason, type Track } from "@paani/shared";
import Image from "next/image";
import { useRef, useState } from "react";
import { post, saveReport, SendError } from "@/lib/client";
import { PhotoInput } from "./PhotoInput";
import { Actions, BrandCard, ErrorText, Icon, PhotoBox, PhotoButtons, PhotoTag, Screen, Sheet, Tag, chip, dashedButton, primaryButton, roundLight } from "./ui";
import { usePhoto } from "./usePhoto";

const REASONS: [StillBrokenReason, string][] = [
  ["same", "Same problem"],
  ["came_back", "It came back"],
  ["other", "Something else"],
];

export function StillBroken({ token, track, onBack, onFollow }: { token: string; track: Track; onBack: () => void; onFollow: (token: string) => void }) {
  const { asset, org } = track;
  const fileInput = useRef<HTMLInputElement>(null);
  const photo = usePhoto(org.slug);
  const [reason, setReason] = useState<StillBrokenReason>("same");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function send() {
    setSending(true);
    setError(null);
    try {
      const sent = await post<SentReport>(`/track/${token}/still-broken`, { reason, photoId: await photo.id() });
      saveReport(org.slug, sent.token);
      setSentTo(sent.token);
    } catch (e) {
      if (e instanceof SendError && e.code === "photo_gone") photo.forgetUpload();
      setError(e instanceof SendError ? e.message : "We could not send this. Please try again.");
    } finally {
      setSending(false);
    }
  }

  const back = !sentTo && <button type="button" onClick={onBack} aria-label="Back" className={roundLight}><Icon name="back" /></button>;
  const text = "text-base leading-[1.45] text-muted";
  return (
    <Screen split>
      <PhotoInput ref={fileInput} onFile={(file) => photo.choose(file).then(() => setError(null), (e: Error) => setError(e.message))} />
      {asset.kind === "truck" ? (
        <BrandCard org={org.name} title={asset.name} className="h-[252px]">{asset.routeLabel}</BrandCard>
      ) : (
        <PhotoBox className="h-[252px]">
          <Image
            src={photo.photo?.url ?? track.photoUrl ?? "/images/station.jpg"}
            alt={photo.photo ? "Your new photo" : "The tap before the repair"}
            fill
            unoptimized
            className="object-cover object-[50%_32%]"
          />
          <PhotoButtons>{back}</PhotoButtons>
          <PhotoTag><Tag big tone="white">{asset.name}</Tag></PhotoTag>
        </PhotoBox>
      )}
      <Sheet>
        {sentTo ? (
          <>
            <div role="status" className="px-1.5">
              <h1 className="display text-[34px]">Your report is open again</h1>
              <p className={`mt-2.5 ${text}`}>The manager sees it first and decides who should go back.</p>
            </div>
            <Actions>
              <button type="button" onClick={() => onFollow(sentTo)} className={primaryButton}>Follow the {asset.kind === "truck" ? "report" : "repair"}</button>
            </Actions>
          </>
        ) : (
          <>
            <div className="px-1.5 pb-[18px]">
              <h1 className="display text-[32px]">Tell us it is still {asset.kind === "truck" ? "a problem" : "broken"}</h1>
              <p className={`mt-2 ${text}`}>Your report opens again with its first deadline, so the full wait is counted.</p>
            </div>
            <p className="px-1.5 pb-2.5 text-base font-medium">What do you see?</p>
            <div role="group" aria-label="What do you see?" className="flex flex-wrap gap-2">
              {REASONS.map(([key, label]) => (
                <button key={key} type="button" aria-pressed={reason === key} onClick={() => setReason(key)} className={chip(reason === key)}>{label}</button>
              ))}
            </div>
            <button type="button" onClick={() => fileInput.current?.click()} disabled={sending || photo.preparing} aria-busy={photo.preparing} className={`mt-3.5 ${dashedButton}`}>
              <Icon name={photo.photo ? "check" : "camera"} />
              {photo.preparing ? "Getting it ready..." : photo.photo ? "New photo added" : "Add a new photo (optional)"}
            </button>
            <Actions>
              <ErrorText>{error}</ErrorText>
              <button type="button" onClick={send} disabled={sending || photo.preparing} aria-busy={sending} className={primaryButton}>{sending ? "Sending..." : "Open my report again"}</button>
              {asset.kind === "truck" && <button type="button" onClick={onBack} className="h-11 cursor-pointer text-base font-medium">Back</button>}
            </Actions>
          </>
        )}
      </Sheet>
    </Screen>
  );
}
