import type { ReactNode } from "react";

const PATHS = {
  back: "M15 5l-7 7 7 7",
  share: "M12 15V4M8 7l4-4 4 4M5 12v7h14v-7",
  camera:
    "M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.5 3.5-7 8-7s8 2.5 8 7",
  check: "M5 12.5l4.5 4.5L19 7.5",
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

const ROUND = "flex size-11 items-center justify-center rounded-full shadow-[0_4px_14px_rgba(10,37,144,.14)]";
export const roundLight = `${ROUND} bg-white text-ink`;
export const roundDark = `${ROUND} bg-[rgba(10,37,144,.62)] text-white`;

const BUTTON =
  "flex items-center justify-center gap-2.5 rounded-button px-5 font-semibold whitespace-nowrap cursor-pointer disabled:cursor-default disabled:opacity-60";
export const primaryButton = `${BUTTON} bg-primary text-white`;
export const outlineButton = `${BUTTON} border border-[#C3CCE2] bg-white text-ink`;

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
    <span className="inline-flex h-7 items-center rounded-lg bg-mist px-[11px] text-[13px] font-semibold text-muted">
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
