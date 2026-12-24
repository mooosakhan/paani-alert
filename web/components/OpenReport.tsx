import { formatHours, formatWhen, targetAdjective, type AssetPage, type PublicAsset } from "@paani/shared";
import Image from "next/image";
import { Actions, Body, ErrorText, Facts, PhotoBox, PhotoTag, SampleTag, Screen, Tag, outlineButton, primaryButton } from "./ui";

type Props = {
  asset: PublicAsset;
  report: AssetPage["openReports"][number];
  now: string;
  busy: boolean;
  error: string | null;
  onMeToo: () => void;
  onOther: () => void;
};

export function OpenReport({ asset, report, now, busy, error, onMeToo, onOther }: Props) {
  const left = Date.parse(report.dueAt) - Date.parse(now);
  const late = left <= 0;
  const when = formatWhen(report.createdAt, now).replace(/^[TY]/, (c) => c.toLowerCase());

  return (
    <Screen split>
      <PhotoBox className="h-[282px]">
        {report.photoUrl ? (
          <Image src={report.photoUrl} alt="Photo sent with this report" fill unoptimized className="object-cover object-[50%_40%]" />
        ) : (
          <Image src="/images/station.jpg" alt="" fill priority sizes="(min-width: 1024px) 560px, 480px" className="object-cover object-[74%_50%]" />
        )}
        <PhotoTag><Tag big tone={late ? "alert" : "repair"}>{late ? "Late" : report.assigned ? "In repair" : "Reported"}</Tag></PhotoTag>
      </PhotoBox>
      <Body>
        <div className="px-1.5">
          <h1 className="display text-[33px]">Someone already reported this tap</h1>
          <p className="mt-2 text-base leading-[1.45] text-muted">{asset.name}. {report.title}, reported {when}.</p>
          {asset.isSample && <div className="mt-3 flex"><SampleTag /></div>}
        </div>
        <div className="mt-4 mb-3.5">
          <Facts
            items={[
              [report.affected === 1 ? "1 person" : `${report.affected} people`, "Waiting for this repair"],
              [formatHours(Math.abs(left)), `${late ? "Past" : "Left of"} the ${targetAdjective(report.targetHours)} target`],
            ]}
          />
        </div>
        <p className="px-1.5 text-base leading-[1.45]">Same problem? Add yourself, so the manager sees how many people are waiting.</p>
        <Actions>
          <ErrorText>{error}</ErrorText>
          <button type="button" onClick={onMeToo} disabled={busy} className={primaryButton}>{busy ? "Adding you..." : "I have this problem too"}</button>
          <button type="button" onClick={onOther} disabled={busy} className={outlineButton}>Report a different problem</button>
        </Actions>
      </Body>
    </Screen>
  );
}
