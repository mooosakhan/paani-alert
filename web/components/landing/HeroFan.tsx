"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Glass } from "../icons";
import { Icon, Ticks } from "../ui";

// Paanch cards pankhe ki tarah. Mouse ke sath halki si harkat (12px tak), aur "reduced motion" mein bilkul nahi.
export function HeroFan() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const move = (e: PointerEvent) => {
      box.current?.style.setProperty("--mx", String(e.clientX / innerWidth - 0.5));
      box.current?.style.setProperty("--my", String(e.clientY / innerHeight - 0.5));
    };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, []);
  return (
    <div ref={box} className="relative z-10 mt-14 flex items-end justify-center [--mx:0] [--my:0]">
      <Card depth={24} from={300} className="z-0 hidden -mr-5 mb-1 rotate-[-11deg] bg-white p-[9px] lg:block">
        <Photo src="/images/tap-leaking.jpg" alt="A leaking tap" tag="Leaking" />
      </Card>
      <Card depth={16} from={150} className="z-10 -mr-3 mb-6 rotate-[-5.5deg] bg-white p-3 pr-4 sm:-mr-6 text-ink sm:p-6">
        <div>
          <p className="text-[15px] leading-[1.15] font-medium tracking-[-0.035em] sm:text-[22px]">Sector 33 Market</p>
          <p className="mt-1 text-[13px] text-muted sm:text-[15px]">Korangi, 1.2 km away</p>
        </div>
        <div>
          <div aria-hidden className="flex gap-1 sm:gap-2 max-sm:[&_svg]:h-auto max-sm:[&_svg]:w-[19px]">
            {(["full", "full", "full", "dry"] as const).map((w, i) => <Glass key={i} water={w} size={37} />)}
          </div>
          <p className="mt-2 text-[13px] font-medium sm:mt-3.5 sm:text-[17px]">3 of 4 running</p>
        </div>
      </Card>
      <Card depth={8} big className="z-20 bg-night p-4 text-left text-white sm:p-[26px]">
        <p className="flex items-center justify-between text-[15px] font-medium sm:text-[17px]">Time left<Icon name="clock" size={24} /></p>
        <div>
          <p className="flex items-start text-[60px] leading-[0.9] tracking-[-0.065em] sm:text-[104px]">71<span className="ml-1 text-sm leading-[1.2] tracking-normal text-[#A9B3BA] sm:ml-2 sm:text-[22px]">hours</span></p>
          <div style={{ "--wait": "0.7s" } as CSSProperties} className="mt-4 h-6 overflow-hidden sm:mt-5 sm:h-[34px]"><div className="sm:hidden"><Ticks grow value={17 / 18} count={18} height={24} rest="bg-[#3A4249]" /></div><div className="max-sm:hidden"><Ticks grow value={35 / 36} height={34} rest="bg-[#3A4249]" /></div></div>
        </div>
      </Card>
      <Card depth={16} from={-150} className="z-10 mb-6 -ml-3 rotate-[5.5deg] bg-white p-3 pl-5 text-ink sm:-ml-6 sm:p-6 sm:pl-11">
        <span className="flex size-11 items-center justify-center rounded-full bg-tint sm:size-[58px]"><Icon name="person" size={24} /></span>
        <div>
          <p className="text-[15px] leading-[1.15] font-medium tracking-[-0.035em] sm:text-[22px]">Technician</p>
          <p className="mt-1 text-[13px] leading-snug text-muted sm:text-[15px]">Has your report, covers Korangi</p>
        </div>
      </Card>
      <Card depth={24} from={-300} className="z-0 mb-1 -ml-5 hidden rotate-[11deg] bg-white p-[9px] lg:block">
        <Photo src="/images/tap-fixed.jpg" alt="The same tap running after the repair" tag="The water is back" />
      </Card>
    </div>
  );
}

// from: khulte waqt beech wale card ke peeche se kitni door se nikle
function Card({ depth, from = 0, big, className, children }: { depth: number; from?: number; big?: boolean; className: string; children: ReactNode }) {
  return (
    <div style={{ translate: `calc(var(--mx) * ${depth}px) calc(var(--my) * ${depth}px)`, "--from": `${from}px` } as CSSProperties}
      className={`fan flex flex-none flex-col justify-between rounded-[26px] text-left shadow-[0_24px_50px_rgba(10,30,110,.24)] transition-[translate] duration-300 ease-out sm:rounded-[36px] ${big ? "h-[204px] w-[142px] sm:h-[316px] sm:w-[300px]" : "h-[178px] w-[116px] sm:h-[296px] sm:w-[250px]"} ${className}`}>
      {children}
    </div>
  );
}
const Photo = ({ src, alt, tag }: { src: string; alt: string; tag: string }) => (
  <div className="photo-wait relative size-full overflow-hidden rounded-[27px] bg-tint2">
    <Image src={src} alt={alt} fill sizes="240px" className="object-cover object-[50%_32%]" />
    <span className="absolute top-3 left-3 rounded-full bg-white px-3.5 py-2 text-base font-medium text-ink">{tag}</span>
  </div>
);
