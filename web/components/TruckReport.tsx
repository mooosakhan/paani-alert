"use client";

import { formatTarget, type AssetPage, type PublicOrg } from "@paani/shared";
import { useState } from "react";
import { MyReportsLink } from "./MyReportsLink";
import { BrandHeader, ErrorText, Icon, SampleTag, Screen, Sheet, chip, dashedButton, primaryButton } from "./ui";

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
    <Screen>
      <BrandHeader org={org.name} title={asset.name}>
        {[asset.routeLabel, asset.driverLabel].filter(Boolean).join(". ")}
      </BrandHeader>
      <Sheet>
        {asset.isSample && <SampleTag />}
        {unsafe && (
          <p className="rounded-button bg-broken-bg px-4 py-3 text-[15px] leading-snug font-semibold text-broken">
            Do not drink this water. {unsafe.title} was reported from this truck.
          </p>
        )}
        <h2 className="text-xl leading-[1.3] font-semibold">What went wrong?</h2>
        <div role="group" aria-label="What went wrong?" className="flex flex-wrap gap-[9px]">
          {problems.map((p) => (
            <button key={p.key} type="button" aria-pressed={p.key === problemKey} onClick={() => onPick(p.key)} className={chip(p.key === problemKey)}>
              {p.label}
            </button>
          ))}
        </div>
        <p className="text-[15px] leading-[1.45] text-muted">
          {picked && `You get an answer within ${formatTarget(picked.targetHours)}. `}The driver does not see who reported.
        </p>
        <button type="button" onClick={onPhoto} disabled={busy} className={dashedButton}>
          <Icon name={photoUrl ? "check" : "camera"} />
          {photoUrl ? "Photo added" : "Add a photo (optional)"}
        </button>
        <div>
          <label htmlFor="where" className="mb-[7px] block text-[15px] font-semibold">
            Where were you waiting?
          </label>
          <input
            id="where"
            value={where}
            onChange={(e) => setWhere(e.target.value)}
            maxLength={200}
            placeholder="For example: street 4, near the shop"
            className="block h-[50px] w-full rounded-button border border-[#C3CCE2] px-[15px] text-base"
          />
        </div>
        <ErrorText>{error}</ErrorText>
        <div className="mt-auto flex flex-col gap-2.5">
          <button type="button" onClick={() => onSend(where)} disabled={busy} className={`${primaryButton} h-[60px] flex-none text-lg`}>
            {sending ? "Sending..." : "Send report"}
          </button>
          <MyReportsLink org={org.slug} base={base} />
        </div>
      </Sheet>
    </Screen>
  );
}
