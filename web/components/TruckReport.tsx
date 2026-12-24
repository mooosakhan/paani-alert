"use client";

import { formatTarget, type AssetPage, type PublicOrg } from "@paani/shared";
import { useState } from "react";
import { MoreLinks } from "./MyReportsLink";
import { TextField } from "./staff/kit";
import { Actions, BrandCard, ErrorText, Icon, Screen, Sheet, chip, dashedButton, primaryButton } from "./ui";

type Props = {
  org: PublicOrg;
  base: string;
  page: AssetPage;
  problemKey: string | null;
  onPick: (key: string) => void;
  photoUrl: string | null;
  onPhoto: () => void;
  busy: boolean;
  sending: boolean;
  error: string | null;
  onSend: (where: string) => void;
};

export function TruckReport({ org, base, page, problemKey, onPick, photoUrl, onPhoto, busy, sending, error, onSend }: Props) {
  const [where, setWhere] = useState("");
  const { asset, problems, unsafe } = page;
  const picked = problems.find((p) => p.key === problemKey);

  return (
    <Screen split>
      <BrandCard org={org.name} title={asset.name} className="min-h-[196px]">{[asset.routeLabel, asset.driverLabel].filter(Boolean).join(". ")}</BrandCard>
      <Sheet>
        {unsafe && (
          <p className="mb-4 rounded-[22px] bg-broken-bg px-5 py-3.5 text-[15px] leading-snug font-medium text-broken">
            Do not drink this water. {unsafe.title} was reported from this truck.
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1.5 pb-3.5">
          <h2 className="text-[22px] leading-tight font-medium tracking-[-0.025em]">What went wrong?</h2>
        </div>
        <div role="group" aria-label="What went wrong?" className="flex flex-wrap gap-2">
          {problems.map((p) => (
            <button key={p.key} type="button" aria-pressed={p.key === problemKey} onClick={() => onPick(p.key)} className={chip(p.key === problemKey)}>{p.label}</button>
          ))}
        </div>
        <p className="px-1.5 py-3.5 text-[15px] leading-[1.45] text-muted">
          {picked && `You get an answer within ${formatTarget(picked.targetHours)}. `}The driver does not see who reported.
        </p>
        <button type="button" onClick={onPhoto} disabled={busy} aria-busy={busy && !sending} className={dashedButton}>
          <Icon name={photoUrl ? "check" : "camera"} />
          {busy && !sending ? "Getting it ready..." : photoUrl ? "Photo added" : "Add a photo (optional)"}
        </button>
        <div className="mt-3.5">
          <TextField label="Where were you waiting?" value={where} onChange={(e) => setWhere(e.target.value)} maxLength={200} placeholder="For example: street 4, near the shop" />
        </div>
        <Actions>
          <ErrorText>{error}</ErrorText>
          <button type="button" onClick={() => onSend(where)} disabled={busy} aria-busy={sending} className={primaryButton}>{sending ? "Sending..." : "Send report"}</button>
          <MoreLinks org={org} base={base} kind={asset.kind} />
        </Actions>
      </Sheet>
    </Screen>
  );
}
