import type { PublicOrg } from "@paani/shared";
import Link from "next/link";
import { myReportsPath } from "./links";
import { FilledIcon, Icon } from "./ui";

// Neeche tairti hui patti: map, meri reports, aur scan. Map band ho to pehla safha.
export function BottomBar({ org, base, active }: { org: PublicOrg; base: string; active: "map" | "reports" }) {
  const map = org.features.includes("publicMap");
  const tab = (on: boolean) => `flex h-[52px] items-center justify-center gap-[9px] rounded-full text-[15px] font-medium ${on ? "flex-[1.15] bg-night text-white" : "flex-1 text-muted"}`;
  return (
    <nav aria-label="Main" className="fixed bottom-4 left-1/2 z-20 flex w-[calc(100%-28px)] max-w-[452px] -translate-x-1/2 gap-2.5">
      <div className="flex h-16 flex-1 rounded-full bg-white p-1.5 shadow-float">
        <Link href={map ? `${base}/map` : base || "/"} aria-current={active === "map" ? "page" : undefined} className={tab(active === "map")}>
          {map ? <FilledIcon name="mapFill" /> : <Icon name="right" className="rotate-180" />}
          {map ? "Map" : "Home"}
        </Link>
        <Link href={myReportsPath(base)} aria-current={active === "reports" ? "page" : undefined} className={tab(active === "reports")}>
          <FilledIcon name="listFill" />
          My reports
        </Link>
      </div>
      <Link href={base || "/"} aria-label="Open a plate code" className="flex size-16 flex-none items-center justify-center rounded-full bg-primary text-on-primary shadow-float">
        <Icon name="scan" size={26} stroke={1.6} />
      </Link>
    </nav>
  );
}
