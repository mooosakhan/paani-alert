import { textOn } from "@paani/shared";
import type { CSSProperties, ReactNode } from "react";

const PATHS = {
  back: "M15 5l-7 7 7 7",
  share: "M12 15V4M8 7l4-4 4 4M5 12v7h14v-7",
  camera:
    "M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.5 3.5-7 8-7s8 2.5 8 7",
  check: "M5 12.5l4.5 4.5L19 7.5",
  next: "M9 5l7 7-7 7",
  directions: "M4 11l16-7-7 16-2-7z",
  truck:
    "M2.5 6.5h11v10h-11zM13.5 10h4l4 3.5v3h-8zM6.5 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
};

export function Icon({ name, size = 21, stroke = 2 }: { name: keyof typeof PATHS; size?: number; stroke?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="block flex-none"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

const ROUND = "flex size-11 items-center justify-center rounded-full shadow-[0_4px_14px_rgba(13,20,48,.14)]";
export const roundLight = `${ROUND} bg-white text-ink`;
export const roundDark = `${ROUND} bg-deep/62 text-white`;

const BUTTON =
  "flex items-center justify-center gap-2.5 rounded-button px-5 font-semibold whitespace-nowrap cursor-pointer disabled:cursor-default disabled:opacity-60";
export const primaryButton = `${BUTTON} bg-primary text-on-primary`;
export const outlineButton = `${BUTTON} border border-[#C3CCE2] bg-white text-ink`;

export const dashedButton =
  "flex h-14 w-full flex-none cursor-pointer items-center justify-center gap-2.5 rounded-button border-2 border-dashed border-[#A9B5D0] bg-white text-base font-semibold text-primary disabled:cursor-default disabled:opacity-60";
export const chip = (on: boolean) =>
  `h-[46px] cursor-pointer rounded-full border px-[17px] text-base font-semibold ${
    on ? "border-primary bg-primary text-on-primary" : "border-[#C3CCE2] bg-white"
  }`;

// Organization ka rang. Is ke andar bg-primary, text-primary waghera usi rang ke ho jate hain.
export function Brand({ color, children }: { color: string; children: ReactNode }) {
  return (
    <div className="contents" style={{ "--brand": color, "--on-brand": textOn(color) } as CSSProperties}>
      {children}
    </div>
  );
}

const TAGS = {
  repair: "bg-repair-bg text-repair-text",
  broken: "bg-broken-bg text-broken",
  fixed: "bg-fixed-bg text-fixed",
  quiet: "bg-mist text-ink",
};
export function Tag({ tone, children }: { tone: keyof typeof TAGS; children: ReactNode }) {
  return (
    <span className={`inline-flex h-7 items-center rounded-lg px-[11px] text-[13px] font-semibold whitespace-nowrap ${TAGS[tone]}`}>
      {children}
    </span>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-button bg-broken-bg px-4 py-3 text-[15px] leading-snug font-medium text-broken">
      {children}
    </p>
  );
}

// Do khanon wali patti: "71 hours / Left of the 3-day target"
export function Facts({ items }: { items: [value: string, label: string][] }) {
  return (
    <dl className="grid grid-cols-2 border-y border-line">
      {items.map(([value, label], i) => (
        <div key={label} className={`flex flex-col-reverse justify-end py-4 ${i ? "border-l border-line pl-5" : ""}`}>
          <dt className="text-sm leading-[1.45] text-muted">{label}</dt>
          <dd className="text-[22px] leading-[1.12] font-semibold tracking-[-0.02em]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// Truck ki screens ka upar wala hissa: organization ka rang, photo nahi
export function BrandHeader({ org, title, tall = false, children }: { org: string; title: string; tall?: boolean; children: ReactNode }) {
  return (
    <div className={`relative flex-none bg-primary text-on-primary ${tall ? "h-[300px]" : "h-[236px]"}`}>
      <div className="absolute inset-x-[22px] bottom-[50px]">
        <p className="mb-3.5 flex items-center gap-2.5 text-base font-semibold">
          <Icon name="truck" size={26} stroke={1.8} />
          {org}
        </p>
        <h1 className="text-[31px] leading-[1.12] font-semibold tracking-[-0.025em]">{title}</h1>
        <p className="mt-1.5 text-base leading-[1.45] opacity-90">{children}</p>
      </div>
    </div>
  );
}

// Phone ki poori screen. Laptop ka apna layout baad ke marhale mein aayega.
export function Screen({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-white">{children}</main>;
}

export function Sheet({ children }: { children: ReactNode }) {
  return (
    <div className="relative -mt-7 flex flex-1 flex-col gap-4 rounded-t-sheet bg-white px-[22px] pt-[26px] pb-6">
      {children}
    </div>
  );
}

export function SampleTag() {
  return (
    <span className="inline-flex h-7 items-center self-start rounded-lg bg-mist px-[11px] text-[13px] font-semibold text-muted">
      Sample data
    </span>
  );
}

export function LoadingScreen() {
  return (
    <Screen>
      <div className="h-[392px] flex-none bg-mist" />
      <Sheet>
        <p role="status" className="text-[17px] text-muted">
          Loading...
        </p>
      </Sheet>
    </Screen>
  );
}

export function MessageScreen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Screen>
      <div className="flex flex-1 flex-col justify-center gap-3 px-[22px]">
        <h1 className="text-[30px] leading-[1.12] font-semibold tracking-[-0.025em]">{title}</h1>
        <p className="text-[17px] leading-normal text-muted">{children}</p>
      </div>
    </Screen>
  );
}
