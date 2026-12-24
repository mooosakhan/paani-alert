"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { formatHours } from "@paani/shared";
import { ErrorText, Icon, outlineButton, type IconName } from "../ui";
import { DropLoader } from "../Loader";

export const card = "rounded-[36px] bg-white px-[30px] py-7 max-md:rounded-[28px] max-md:p-5";
export const heading = "text-2xl leading-[1.2] font-medium tracking-[-0.025em]";
export const quiet = "h-11 flex-none cursor-pointer rounded-full px-3 text-[15px] font-medium underline-offset-3 hover:underline disabled:text-muted";
export const page = "flex min-w-0 flex-1 flex-col gap-3";
export const input =
  "h-[54px] w-full min-w-0 rounded-full border-0 bg-field px-5 text-base font-normal disabled:text-muted";
export const textArea = "block w-full resize-none rounded-[22px] border-0 bg-field px-5 py-[15px] text-base leading-[1.4] font-normal";
export const fieldLabel = "pl-1 text-sm leading-[1.3] font-medium";

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-[7px]">
      <label htmlFor={id} className={fieldLabel}>{label}</label>
      {children(id)}
      {hint && <p className="pl-1 text-[13px] leading-[1.45] text-muted">{hint}</p>}
    </div>
  );
}
export function TextField({ label, hint, className = "", type, ...props }: { label: string; hint?: ReactNode } & ComponentProps<"input">) {
  const [shown, setShown] = useState(false);
  return (
    <Field label={label} hint={hint}>
      {(id) =>
        type === "password" ? (
          <span className="relative">
            <input id={id} type={shown ? "text" : "password"} className={`${input} pr-[58px] ${className}`} {...props} />
            <button type="button" onClick={() => setShown(!shown)} aria-label="Show what I typed" aria-pressed={shown} className={`absolute top-[3px] right-1 flex size-12 cursor-pointer items-center justify-center rounded-full ${shown ? "text-ink" : "text-muted"}`}>
              <Icon name="eye" size={21} />
            </button>
          </span>
        ) : (
          <input id={id} type={type} className={`${input} ${className}`} {...props} />
        )
      }
    </Field>
  );
}
export const SelectField = ({ label, hint, children, ...props }: { label: string; hint?: ReactNode } & ComponentProps<"select">) => (
  <Field label={label} hint={hint}>{(id) => <select id={id} className={`${input} pr-12`} {...props}>{children}</select>}</Field>
);
export const AreaField = ({ label, hint, className = "h-[82px]", ...props }: { label: string; hint?: ReactNode } & ComponentProps<"textarea">) => (
  <Field label={label} hint={hint}>{(id) => <textarea id={id} className={`${textArea} ${className}`} {...props} />}</Field>
);

export function Switch({ label, on, onChange, disabled }: { label: string; on: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      className="flex h-11 w-14 flex-none cursor-pointer items-center disabled:cursor-default disabled:opacity-45">
      <span className={`relative h-8 w-14 rounded-full transition-colors ${on ? "bg-primary" : "bg-dot"}`}>
        <span className={`absolute top-1 size-6 rounded-full bg-white transition-[left] ${on ? "left-7" : "left-1"}`} />
      </span>
    </button>
  );
}

export function Segments<T extends string>({ label, value, options, onChange, wide }: {
  label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void; wide?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className={`flex rounded-full p-[5px] ${wide ? "w-full bg-field" : "bg-white"}`}>
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}
          className={`h-11 cursor-pointer rounded-full px-[18px] text-[15px] font-medium whitespace-nowrap transition-colors ${wide ? "flex-1" : ""} ${value === key ? "bg-night text-white" : ""}`}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function PageHead({ title, children, side }: { title: ReactNode; children?: ReactNode; side?: ReactNode }) {
  return (
    <div className="px-2 pt-1.5 pb-[18px]">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <h1 className="display max-w-[760px] text-[52px] max-md:text-[36px]">{title}</h1>
        {side && <div className="flex flex-wrap items-center gap-2.5 pt-2">{side}</div>}
      </div>
      {children && <p className="mt-2.5 max-w-[720px] text-lg leading-[1.45] text-muted max-md:text-base">{children}</p>}
    </div>
  );
}

export function Avatar({ icon = "person", size = 50 }: { icon?: IconName; size?: number }) {
  return (
    <span style={{ width: size, height: size }} className="flex flex-none items-center justify-center rounded-full bg-tint">
      <Icon name={icon} size={Math.round(size * 0.44)} />
    </span>
  );
}

// "18 h late" / "67 h left" / "35 min left"
export function timeLeft(dueAt: string, now: string) {
  const ms = Date.parse(dueAt) - Date.parse(now);
  const minutes = Math.max(1, Math.floor(Math.abs(ms) / 60_000));
  const text = minutes < 60 ? `${minutes} min` : minutes < 600 && minutes % 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${Math.floor(minutes / 60)} h`;
  return { late: ms <= 0, text: `${text} ${ms <= 0 ? "late" : "left"}`, long: `${formatHours(Math.abs(ms))} ${ms <= 0 ? "late" : "left"}` };
}

// Data aane tak: safhe ki khali shakal (children, bones.tsx se). Fail ho to wajah aur "Try again".
export function Loading({ error, retry, children }: { error?: { message: string }; retry?: () => Promise<void>; children?: ReactNode }) {
  const [trying, setTrying] = useState(false);
  if (!error) return children ?? <div className="appear-late flex justify-center p-6"><DropLoader size={48} /></div>;
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-3 p-4">
      <ErrorText>{error.message}</ErrorText>
      {retry && <button type="button" disabled={trying} aria-busy={trying} onClick={() => (setTrying(true), void retry().finally(() => setTrying(false)))} className={`${outlineButton} h-[50px]! text-base!`}>Try again</button>}
    </div>
  );
}

// Data pehle se dikh raha ho aur taza karna fail ho: chhoti si khabar, safha ghaib nahi
export function StaleNote({ error }: { error?: { message: string } }) {
  if (!error) return null;
  return <p role="status" className="rounded-[22px] bg-repair-bg px-5 py-3.5 text-[15px] font-medium text-repair-text">{error.message} You may be seeing old information.</p>;
}
