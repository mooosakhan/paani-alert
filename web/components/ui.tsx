import { textOn } from "@paani/shared";
import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { Icon, type IconName } from "./icons";

export { FilledIcon, Icon, Logo, LogoMark, type IconName } from "./icons";

export const roundLight = "flex size-12 flex-none cursor-pointer items-center justify-center rounded-full bg-white text-ink disabled:cursor-default disabled:opacity-60";
export const roundNight = "flex size-[46px] flex-none cursor-pointer items-center justify-center rounded-full bg-night text-white";

const BUTTON =
  "flex h-[58px] flex-none cursor-pointer items-center justify-center gap-2.5 rounded-full px-6 text-[17px] leading-none font-medium tracking-[-0.01em] whitespace-nowrap disabled:cursor-default";
export const primaryButton = `${BUTTON} bg-primary text-on-primary disabled:bg-off disabled:text-muted`;
export const outlineButton = `${BUTTON} bg-soft text-ink inset-ring inset-ring-edge disabled:text-muted`;
export const nightButton = `${BUTTON} bg-night text-white disabled:bg-off disabled:text-muted`;
export const textLink = "flex h-11 items-center justify-center px-3 text-base font-medium underline-offset-3 hover:underline";

export const dashedButton =
  "flex h-16 w-full flex-none cursor-pointer items-center justify-center gap-2.5 rounded-[26px] border-[1.5px] border-dashed border-dash text-base font-medium disabled:cursor-default disabled:text-muted";
export const chip = (on: boolean) =>
  `h-[46px] flex-none cursor-pointer rounded-full px-[18px] text-base font-medium whitespace-nowrap ${on ? "bg-night text-white" : "bg-field text-ink"}`;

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
  alert: "bg-broken text-white",
  fixed: "bg-fixed-bg text-fixed",
  quiet: "bg-field text-ink",
  white: "bg-white text-ink",
};
export type Tone = keyof typeof TAGS;
export function Tag({ tone, big = false, children }: { tone: Tone; big?: boolean; children: ReactNode }) {
  return (
    <span className={`inline-flex flex-none items-center rounded-full leading-none font-medium whitespace-nowrap ${big ? "h-[34px] px-3.5 text-sm" : "h-7 px-[11px] text-[13px]"} ${TAGS[tone]}`}>
      {children}
    </span>
  );
}
export const SampleTag = () => <Tag tone="repair" big>Sample data</Tag>;

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-[22px] bg-broken-bg px-5 py-3.5 text-[15px] leading-snug font-medium text-broken">
      {children}
    </p>
  );
}

// Khari lakeeron wala meter. value: 0 se 1, kitna bhara hua.
export function Ticks({ value, count = 36, height = 20, tone = "bg-primary", rest = "bg-[#DDE2E6]", label }: {
  value: number; count?: number; height?: number; tone?: string; rest?: string; label?: string;
}) {
  const on = value <= 0 ? 0 : Math.min(count, Math.max(1, Math.round(value * count)));
  return (
    <span className="flex w-full justify-between" style={{ height }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {Array.from({ length: count }, (_, i) => <span key={i} className={`h-full w-[3px] flex-none rounded-[3px] ${i < on ? tone : rest}`} />)}
    </span>
  );
}

// Kitna waqt baqi hai, 0 se 1. Late ho to poora laal.
export function timeShare(createdAt: string, dueAt: string, now: string) {
  const whole = Date.parse(dueAt) - Date.parse(createdAt);
  const left = Date.parse(dueAt) - Date.parse(now);
  return { late: left <= 0, value: left <= 0 ? 1 : Math.min(1, left / whole) };
}
export function TimeTicks({ createdAt, dueAt, now, ...rest }: { createdAt: string; dueAt: string; now: string; count?: number; height?: number }) {
  const { late, value } = timeShare(createdAt, dueAt, now);
  return <Ticks value={value} tone={late ? "bg-broken" : "bg-primary"} {...rest} />;
}

// Do safed cards: "71 hours / Left of the 3-day target"
export function Facts({ items }: { items: [value: string, label: string][] }) {
  return (
    <dl className="flex gap-2">
      {items.map(([value, label]) => (
        <div key={label} className="flex min-w-0 flex-1 flex-col-reverse justify-end rounded-[24px] bg-white p-[18px]">
          <dt className="mt-1.5 text-sm leading-[1.35] text-muted">{label}</dt>
          <dd className="text-[28px] leading-[1.05] tracking-[-0.04em]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// Tarteeb: poora hua, abhi, baqi
export type StepState = "done" | "current" | "todo";
export function Step({ state, title, children, last = false }: { state: StepState; title: string; children?: ReactNode; last?: boolean }) {
  const now = state === "current";
  return (
    <li className="flex gap-3.5" aria-current={now ? "step" : undefined}>
      <span aria-hidden="true" className="flex w-[42px] flex-none flex-col items-center">
        {now ? (
          <span className="flex size-[42px] items-center justify-center rounded-full bg-tint2"><span className="size-[26px] rounded-full border-5 border-primary bg-white" /></span>
        ) : (
          <span className={`size-7 rounded-full border-5 ${state === "done" ? "border-tint2 bg-primary" : "border-tint0 bg-tint3"}`} />
        )}
        {!last && <span className={`min-h-4 w-0.5 flex-1 dashes ${state === "done" ? "text-primary" : "text-tint3"}`} />}
      </span>
      <span className={`min-w-0 ${now ? "pt-2.5" : "pt-[3px]"} ${last ? "" : "pb-4"}`}>
        <span className={`block text-base leading-[1.3] font-medium tracking-[-0.01em] ${state === "todo" ? "text-muted" : ""}`}>{title}<span className="sr-only">{{ done: ", done", current: ", now", todo: ", not yet" }[state]}</span></span>
        <span className="block text-sm leading-[1.4] text-muted">{children}</span>
      </span>
    </li>
  );
}

export const Cloud = ({ className, small = true }: { className: string; small?: boolean }) => (
  <Image src={small ? "/images/cloud-small.webp" : "/images/cloud.webp"} alt="" width={small ? 700 : 1100} height={small ? 482 : 631} sizes="420px" className={`pointer-events-none absolute h-auto max-w-none ${className}`} />
);

// Upar gol buttons, beech mein naam
export function TopBar({ left, title, right }: { left?: ReactNode; title?: ReactNode; right?: ReactNode }) {
  return (
    <div className="relative z-2 flex flex-none items-center justify-between gap-3 px-4 pt-4">
      {left ?? <span className="w-12" />}
      {title && <p className="min-w-0 truncate text-base font-medium">{title}</p>}
      {right ?? <span className="w-12" />}
    </div>
  );
}

// Kinare se hat kar, gol konon wali photo
export function PhotoBox({ className, children }: { className: string; children: ReactNode }) {
  return <div className={`art relative mx-3 mt-3 flex-none overflow-hidden rounded-[36px] bg-tint2 ${className}`}>{children}</div>;
}
export const PhotoButtons = ({ children }: { children: ReactNode }) => <div className="absolute inset-x-3 top-3 flex justify-between">{children}</div>;
export const PhotoTag = ({ children }: { children: ReactNode }) => <div className="absolute bottom-3.5 left-3.5 flex">{children}</div>;

// Neela hissa, organization ke naam ke sath
export function BrandCard({ org, icon = "truck", title, children, className = "" }: { org: string; icon?: IconName; title: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={`art relative mx-3 mt-3 flex flex-none flex-col justify-between gap-8 overflow-hidden rounded-[36px] bg-primary p-6 text-on-primary ${className}`}>
      <p className="flex items-center gap-2.5 text-base font-medium"><Icon name={icon} size={24} />{org}</p>
      <div>
        <h1 className="display text-[38px]">{title}</h1>
        {children && <p className="mt-1.5 text-base leading-[1.4] opacity-90">{children}</p>}
      </div>
    </div>
  );
}

// Phone par poori screen. Laptop par (split) do gol hisse: globals.css mein .split
export function Screen({ children, split = false }: { children: ReactNode; split?: boolean }) {
  return <main className={`mx-auto flex min-h-dvh w-full max-w-[480px] flex-col ${split ? "split" : ""}`}>{children}</main>;
}

// Photo ke neeche: grey (Body) ya safed, upar se gol (Sheet)
export const Body = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`sheet flex flex-1 flex-col px-4 pt-[22px] pb-[18px] ${className}`}>{children}</div>
);
export const Sheet = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`sheet mt-3 flex flex-1 flex-col rounded-t-[36px] bg-white px-4 pt-[26px] pb-[18px] ${className}`}>{children}</div>
);
export const Actions = ({ children }: { children: ReactNode }) => <div className="mt-auto flex flex-col gap-2.5 pt-5">{children}</div>;

export function LoadingScreen() {
  return (
    <Screen split>
      <PhotoBox className="h-[330px]">{null}</PhotoBox>
      <Body>
        <p role="status" className="px-1.5 text-base text-muted">Loading...</p>
      </Body>
    </Screen>
  );
}

export function MessageScreen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Screen>
      <div className="relative mx-3 mt-3 h-[300px] flex-none overflow-hidden rounded-[36px] bg-primary">
        <Cloud className="-top-10 -right-14 w-[230px]" />
        <Cloud className="-bottom-10 -left-20 w-[230px]" />
      </div>
      <div className="flex flex-1 flex-col px-[22px] pt-7">
        <h1 className="display text-[34px]">{title}</h1>
        <p className="mt-3 text-base leading-[1.45] text-muted">{children}</p>
      </div>
    </Screen>
  );
}
