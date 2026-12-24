import { formatHours, formatWhen, targetAdjective, type AssetPage, type PublicAsset } from "@paani/shared";
import Image from "next/image";
import { ErrorText, Facts, SampleTag, Screen, Sheet, Tag, outlineButton, primaryButton } from "./ui";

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
    <Screen>
      <div className="relative h-[372px] flex-none">
        {report.photoUrl ? (
          <Image src={report.photoUrl} alt="Photo sent with this report" fill unoptimized className="object-cover object-[50%_45%]" />
        ) : (
          <Image src="/images/station.jpg" alt="" fill priority sizes="480px" className="object-cover object-[74%_50%]" />
        )}
        <div className="absolute bottom-11 left-[18px]">
          <Tag tone={late ? "broken" : "repair"}>{late ? "Late" : report.assigned ? "In repair" : "Reported"}</Tag>
        </div>
      </div>
      <Sheet>
        <div>
          <h1 className="text-[30px] leading-[1.12] font-semibold tracking-[-0.025em]">Someone already reported this tap</h1>
          <p className="mt-2 text-base leading-[1.45] text-muted">
            {asset.name}. {report.title}, reported {when}.
          </p>
          {asset.isSample && (
            <div className="mt-3">
              <SampleTag />
            </div>
          )}
        </div>
        <Facts
          items={[
            [report.affected === 1 ? "1 person" : `${report.affected} people`, "Waiting for this repair"],
            [formatHours(Math.abs(left)), `${late ? "Past" : "Left of"} the ${targetAdjective(report.targetHours)} target`],
          ]}
        />
        <p className="text-[17px] leading-[1.45]">Same problem? Add yourself, so the manager sees how many people are waiting.</p>
        <ErrorText>{error}</ErrorText>
        <div className="mt-auto flex flex-col gap-2.5">
          <button type="button" onClick={onMeToo} disabled={busy} className={`${primaryButton} h-[60px] text-lg`}>
            {busy ? "Adding you..." : "I have this problem too"}
          </button>
          <button type="button" onClick={onOther} disabled={busy} className={`${outlineButton} h-[52px] text-base`}>
            Report a different problem
          </button>
        </div>
      </Sheet>
    </Screen>
  );
}
