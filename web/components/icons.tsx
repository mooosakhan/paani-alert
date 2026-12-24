import { FILLED_ICONS, ICONS } from "@paani/shared";
import { useId } from "react";

export type IconName = keyof typeof ICONS;
export function Icon({ name, size = 22, stroke = 1.5, className = "" }: { name: IconName; size?: number; stroke?: number; className?: string }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" className={`block flex-none ${className}`}>
      <path d={ICONS[name]} />
    </svg>
  );
}
export function FilledIcon({ name, size = 22 }: { name: keyof typeof FILLED_ICONS; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className="block flex-none">
      <path d={FILLED_ICONS[name]} />
    </svg>
  );
}

// Boond aur laal dot. Boond ka rang text se aata hai.
export function LogoMark({ size = 26 }: { size?: number }) {
  const id = useId();
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" className="block flex-none">
      <mask id={id}><rect width="24" height="24" fill="#fff" /><circle cx="17.2" cy="7.4" r="4.7" /></mask>
      <path d="M10.8 1.8c4.9 5.6 7.7 9.4 7.7 13a7.7 7.7 0 0 1-15.4 0c0-3.6 2.8-7.4 7.7-13z" fill="currentColor" mask={`url(#${id})`} />
      <circle cx="17.2" cy="7.4" r="3.2" fill="#D91C33" />
    </svg>
  );
}
export const Logo = ({ size = 26, text = 21 }: { size?: number; text?: number }) => (
  <span className="inline-flex items-center gap-[9px] leading-none font-semibold tracking-[-0.035em] whitespace-nowrap" style={{ fontSize: text }}>
    <LogoMark size={size} />
    Paani Alert
  </span>
);

// Gilas: pani hai, kam hai, ya nahi
const LEVEL = { full: 7, low: 16, dry: 26 };
export type Water = keyof typeof LEVEL;
export function Glass({ water, size = 21 }: { water: Water; size?: number }) {
  const top = LEVEL[water];
  return (
    <svg aria-hidden="true" width={size} height={(size * 4) / 3} viewBox="0 0 21 28" className="block flex-none text-primary">
      <path d="M2.200 1.500h16.600a1 1 0 0 1 1 1.100L17.900 24a3 3 0 0 1-3 2.700H6.100A3 3 0 0 1 3.100 24L1.200 2.600a1 1 0 0 1 1-1.100z" fill="#fff" stroke="#C5CED5" strokeWidth="1.4" />
      {top < 25 && <path d={`M${2.9 + (top - 7) * 0.09} ${top}H${18.1 - (top - 7) * 0.09}L16.600 23.300a2 2 0 0 1-2 1.800H6.400a2 2 0 0 1-2-1.800z`} fill="currentColor" />}
    </svg>
  );
}
