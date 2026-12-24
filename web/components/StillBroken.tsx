"use client";

import { type SentReport, type StillBrokenReason, type Track } from "@paani/shared";
import Image from "next/image";
import { useRef, useState } from "react";
import { post, saveReport, SendError } from "@/lib/client";
import { PhotoInput } from "./PhotoInput";
import { BrandHeader, ErrorText, Icon, Screen, Sheet, Tag, chip, dashedButton, primaryButton, roundLight } from "./ui";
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

  const heading = "text-[30px] leading-[1.12] font-semibold tracking-[-0.025em]";
  return (
    <Screen>
      <PhotoInput ref={fileInput} onFile={(file) => photo.choose(file).then(() => setError(null), (e: Error) => setError(e.message))} />
      <div className="relative flex-none">
        {asset.kind === "truck" ? (
          <BrandHeader org={org.name} title={asset.name} tall>
            {asset.routeLabel}
          </BrandHeader>
        ) : (
          <div className="relative h-[300px]">
            <Image
              src={photo.photo?.url ?? track.photoUrl ?? "/images/station.jpg"}
              alt={photo.photo ? "Your new photo" : "The tap before the repair"}
              fill
              unoptimized
              className="object-cover object-[50%_45%]"
            />
            <div className="absolute bottom-11 left-[18px]">
              <Tag tone="quiet">{asset.name}</Tag>
            </div>
          </div>
        )}
        {!sentTo && (
          <button type="button" onClick={onBack} aria-label="Back" className={`${roundLight} absolute top-5 left-[18px] cursor-pointer`}>
            <Icon name="back" />
          </button>
        )}
      </div>
      <Sheet>
        {sentTo ? (
          <>
            <div role="status">
              <h1 className={heading}>Your report is open again</h1>
              <p className="mt-2 text-[17px] leading-[1.45] text-muted">The manager sees it first and decides who should go back.</p>
            </div>
            <button type="button" onClick={() => onFollow(sentTo)} className={`${primaryButton} mt-auto h-[60px] flex-none text-lg`}>
              Follow the {asset.kind === "truck" ? "report" : "repair"}
            </button>
          </>
        ) : (
          <>
            <div>
              <h1 className={heading}>Tell us it is still {asset.kind === "truck" ? "a problem" : "broken"}</h1>
              <p className="mt-2 text-[17px] leading-[1.45] text-muted">
                Your report opens again with its first deadline, so the full wait is counted.
              </p>
            </div>
            <div>
              <p className="mb-2.5 text-[15px] font-semibold">What do you see?</p>
              <div role="group" aria-label="What do you see?" className="flex flex-wrap gap-[9px]">
                {REASONS.map(([key, label]) => (
                  <button key={key} type="button" aria-pressed={reason === key} onClick={() => setReason(key)} className={chip(reason === key)}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <button type="button" onClick={() => fileInput.current?.click()} disabled={sending || photo.preparing} className={dashedButton}>
              <Icon name={photo.photo ? "check" : "camera"} />
              {photo.preparing ? "Getting it ready..." : photo.photo ? "New photo added" : "Add a new photo (optional)"}
            </button>
            <ErrorText>{error}</ErrorText>
            <button type="button" onClick={send} disabled={sending || photo.preparing} className={`${primaryButton} mt-auto h-[60px] flex-none text-lg`}>
              {sending ? "Sending..." : "Open my report again"}
            </button>
          </>
        )}
      </Sheet>
    </Screen>
  );
}
