import type { AssetPage, PublicAsset } from "@paani/shared";
import Image from "next/image";
import Link from "next/link";
import { trackPath } from "./links";
import { Icon, SampleTag, Screen, Sheet, Tag, outlineButton, primaryButton } from "./ui";

type Props = { base: string; asset: PublicAsset; unsafe: NonNullable<AssetPage["unsafe"]>; onOther: () => void };

// "Show points near me" map ke sath aayega (marhala 8). Tab tak qareebi point ka seedha raasta.
export function DirtyWater({ base, asset, unsafe, onOther }: Props) {
  const { nearest } = unsafe;
  return (
    <Screen>
      <div className="relative h-[330px] flex-none">
        <Image
          src="/images/station.jpg"
          alt="Row of steel taps on a blue tiled wall"
          fill
          priority
          sizes="480px"
          className="object-cover object-[74%_50%]"
        />
        <div className="absolute bottom-11 left-[18px]">
          <Tag tone="broken">{unsafe.title} reported</Tag>
        </div>
      </div>
      <Sheet>
        <div>
          <h1 className="text-[30px] leading-[1.12] font-semibold tracking-[-0.025em]">Do not drink this water</h1>
          <p className="mt-2 text-[17px] leading-[1.45] text-muted">
            {unsafe.title} was reported at {asset.name}. Please use another point until this one is fixed.
          </p>
          {asset.isSample && (
            <div className="mt-3">
              <SampleTag />
            </div>
          )}
        </div>
        {nearest && (
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${nearest.lat},${nearest.lng}`}
            target="_blank"
            rel="noopener"
            className="flex items-center gap-3.5 border-y border-line py-4"
          >
            <span className="flex size-[46px] flex-none items-center justify-center rounded-full bg-mist text-primary">
              <Icon name="directions" />
            </span>
            <span className="flex-1">
              <span className="block text-[17px] leading-[1.45] font-semibold">{nearest.name}</span>
              <span className="block text-[15px] leading-[1.45] text-muted">Closest point with no open report</span>
            </span>
            <span className="text-muted">
              <Icon name="next" size={20} />
            </span>
          </a>
        )}
        <p className="text-[15px] leading-[1.45] text-muted">This warning stays until the repair is confirmed.</p>
        <div className="mt-auto flex flex-col gap-2.5">
          <Link href={trackPath(base, unsafe.token)} className={`${primaryButton} h-[60px] text-lg`}>
            Follow this repair
          </Link>
          <button type="button" onClick={onOther} className={`${outlineButton} h-[52px] text-base`}>
            Report a different problem
          </button>
        </div>
      </Sheet>
    </Screen>
  );
}
