import type { AssetPage, PublicAsset } from "@paani/shared";
import Image from "next/image";
import Link from "next/link";
import { trackPath } from "./links";
import { Avatar } from "./staff/kit";
import { Actions, Body, Icon, PhotoBox, PhotoTag, SampleTag, Screen, Tag, outlineButton, primaryButton, textLink } from "./ui";

type Props = { base: string; map: boolean; asset: PublicAsset; unsafe: NonNullable<AssetPage["unsafe"]>; onOther: () => void };

export function DirtyWater({ base, map, asset, unsafe, onOther }: Props) {
  const { nearest } = unsafe;
  return (
    <Screen split>
      <PhotoBox className="h-[300px]">
        <Image src="/images/station.jpg" alt="Row of steel taps on a blue tiled wall" fill priority sizes="(min-width: 1024px) 560px, 480px" className="object-cover object-[74%_50%]" />
        <PhotoTag><Tag big tone="alert">{unsafe.title} reported</Tag></PhotoTag>
      </PhotoBox>
      <Body>
        <div className="px-1.5">
          <h1 className="display text-[40px]">Do not drink<br />this water</h1>
          <p className="mt-3 text-base leading-[1.45] text-muted">
            {unsafe.title} was reported at {asset.name}. Please use another point until this one is fixed.
          </p>
          {asset.isSample && <div className="mt-3 flex"><SampleTag /></div>}
        </div>
        {nearest && (
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${nearest.lat},${nearest.lng}`} target="_blank" rel="noopener" className="mt-5 flex items-center gap-3.5 rounded-[28px] bg-white py-3 pr-4 pl-3">
            <Avatar icon="directions" />
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] leading-tight font-medium tracking-[-0.015em]">{nearest.name}</span>
              <span className="block text-sm leading-[1.45] text-muted">Closest point with no open report</span>
            </span>
            <span className="text-muted"><Icon name="next" size={20} /></span>
          </a>
        )}
        <p className="mt-3 px-1.5 text-sm leading-[1.45] text-muted">This warning stays until the repair is confirmed.</p>
        <Actions>
          {map && <Link href={`${base}/map`} className={primaryButton}>Show points near me</Link>}
          <Link href={trackPath(base, unsafe.token)} className={map ? outlineButton : primaryButton}>Follow this repair</Link>
          <button type="button" onClick={onOther} className={`${textLink} cursor-pointer`}>Report a different problem</button>
        </Actions>
      </Body>
    </Screen>
  );
}
