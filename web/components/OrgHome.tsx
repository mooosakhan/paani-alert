"use client";

import type { PublicOrg } from "@paani/shared";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { assetPath, myReportsPath } from "./links";
import { input } from "./staff/kit";
import { Body, BrandCard, Icon, PhotoBox, PhotoButtons, PhotoTag, Screen, Tag, primaryButton, roundLight, type IconName } from "./ui";

// Organization ka pehla safha (/o/saylani). Zyada tar log QR se aate hain, yeh un ke liye jo address likh kar aayen.
export function OrgHome({ org, base }: { org: PublicOrg; base: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const truck = !org.kinds.includes("water_point");
  const links: [IconName, string, string, boolean][] = [
    ["map", "See water points on the map", `${base}/map`, org.features.includes("publicMap")],
    ["requests", truck ? "Ask for a tanker" : `Ask for a new ${org.offer.name}`, `${base}/ask`, org.features.includes("requests") && org.acceptsReports],
    ["list", "My reports", myReportsPath(base), true],
    ["bike", "Ride past the points in 3D", `${base}/ride`, org.features.includes("ride")],
    ["person", "Staff sign in", `${base}/login`, true],
  ];
  const back = <Link href="/" aria-label="Back to Paani Alert" className={roundLight}><Icon name="back" /></Link>;
  return (
    <Screen split>
      {truck ? (
        <BrandCard org={org.name} back={back} title={<>Truck late,<br />or bad water?</>} className="min-h-[260px]">Tell us, and get an answer with a time.</BrandCard>
      ) : (
        <PhotoBox className="h-[300px]">
          <Image src="/images/station.jpg" alt="Row of steel taps on a blue tiled wall" fill priority sizes="(min-width: 1024px) 560px, 480px" className="object-cover object-[74%_50%]" />
          <PhotoButtons>{back}</PhotoButtons>
          <PhotoTag><Tag big tone="white">{org.name}</Tag></PhotoTag>
        </PhotoBox>
      )}
      <Body>
        <div className="px-1.5">
          {!truck && <h1 className="display text-[38px]">See a broken tap?</h1>}
          <p className="mt-2 text-base leading-[1.45] text-muted">Scan the QR plate with your phone camera. No plate near you? Type its code.</p>
        </div>
        <form className="mt-4 flex gap-2" onSubmit={(e) => (e.preventDefault(), code.trim() && router.push(assetPath(base, code.trim().toUpperCase())))}>
          <input aria-label="Code on the plate" value={code} onChange={(e) => setCode(e.target.value)} maxLength={32} autoCapitalize="characters" autoComplete="off" placeholder={truck ? "KHI-014" : "PA-001"}
            className={`${input} h-[58px]! bg-white! text-[17px]! font-medium! uppercase`} />
          <button type="submit" disabled={!code.trim()} className={primaryButton}>Open</button>
        </form>
        <ul className="mt-2 flex flex-col gap-2">
          {links.filter(([, , , show]) => show).map(([icon, text, href]) => (
            <li key={href}>
              <Link href={href} className="flex items-center gap-3.5 rounded-[26px] bg-white p-2.5 pr-5 text-[17px] font-medium tracking-[-0.015em]">
                <span className="flex size-12 flex-none items-center justify-center rounded-full bg-tint"><Icon name={icon} /></span>
                <span className="flex-1">{text}</span>
                <span className="text-muted"><Icon name="next" size={20} /></span>
              </Link>
            </li>
          ))}
        </ul>
      </Body>
    </Screen>
  );
}
