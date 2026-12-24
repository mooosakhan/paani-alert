"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { MIN_PASSWORD, type Me, type PublicOrg } from "@paani/shared";
import { SendError } from "@/lib/client";
import { forgetAll, homeFor, staffApi, useAction, useApi } from "@/lib/staff";
import { ErrorText, Icon, Logo, LogoMark, chip, outlineButton, primaryButton, roundLight } from "../ui";
import { FullPage } from "./bones";
import { Loading, TextField } from "./kit";

const main = `${primaryButton} w-full`;
const second = `${outlineButton} w-full`;
const link = "text-[15px] font-medium underline-offset-3 hover:underline";
const inline = "font-medium text-ink underline underline-offset-3";

// Phone par upar grey surkhi aur neeche safed form. Laptop par do gol hisse: form aur neela hissa.
export function AuthFrame({ title, text, home, children, foot }: { title: string; text: ReactNode; home: string; children: ReactNode; foot?: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col lg:grid lg:grid-cols-[1fr_1.15fr] lg:gap-5 lg:p-5">
      <section className="flex flex-1 flex-col max-lg:mx-auto max-lg:w-full max-lg:max-w-[480px] lg:rounded-[40px] lg:bg-white lg:p-9">
        <div className="flex items-center justify-between px-4 pt-4 lg:hidden">
          <Link href={home} aria-label="Back" className={roundLight}><Icon name="back" /></Link>
          <span className="flex size-12 items-center justify-center rounded-full bg-primary text-on-primary"><LogoMark size={26} /></span>
        </div>
        <Link href={home} className="self-start max-lg:hidden"><Logo size={30} text={24} /></Link>
        <div className="flex flex-1 flex-col lg:m-auto lg:w-[420px] lg:flex-none lg:py-8">
          <div className="px-[22px] pt-[26px] pb-5 lg:px-0 lg:pt-0 lg:pb-[30px]">
            <h1 className="display text-4xl lg:text-[60px]">{title}</h1>
            <p className="mt-2 text-base leading-[1.45] text-muted lg:mt-2.5 lg:text-lg">{text}</p>
          </div>
          <div className="flex flex-1 flex-col gap-4 max-lg:rounded-t-[36px] max-lg:bg-white max-lg:px-4 max-lg:pt-[26px] max-lg:pb-[18px] sm:max-lg:mb-5 sm:max-lg:rounded-[36px]">
            {children}
            {foot && <p className="mt-auto pt-4 text-center text-[15px] leading-[1.45] text-muted lg:hidden">{foot}</p>}
          </div>
        </div>
        {foot && <p className="text-center text-base leading-[1.45] text-muted max-lg:hidden">{foot}</p>}
      </section>
      <section aria-hidden="true" className="relative overflow-hidden rounded-[40px] bg-primary max-lg:hidden">
        <Image src="/images/drops-a.webp" alt="" width={460} height={478} className="absolute top-16 left-[54px] h-auto w-[150px]" />
        <Image src="/images/drops-b.webp" alt="" width={438} height={416} className="absolute right-16 bottom-[130px] h-auto w-[150px]" />
        <Image src="/images/rings.webp" alt="" width={1600} height={521} className="absolute bottom-[26px] -left-[122px] h-auto w-[610px] max-w-none" />
        <Image src="/images/clay-tap.webp" alt="" width={860} height={860} priority className="absolute top-1/2 left-1/2 h-auto w-[min(600px,82%)] -translate-x-1/2 -translate-y-[55%]" />
      </section>
    </main>
  );
}

const submit = (work: () => void) => (event: FormEvent) => {
  event.preventDefault();
  work();
};

// next: sirf apni hi site ka safha
const safeNext = (me: Me) => {
  const next = new URLSearchParams(window.location.search).get("next");
  const home = homeFor(me);
  return next && (next === home || next.startsWith(`${home}/`)) ? next : home;
};

export function Login({ org, base, orgKey }: { org?: PublicOrg; base: string; orgKey?: string }) {
  const { busy, doing, error, run, go } = useAction();
  const [form, setForm] = useState({ email: "", password: "" });
  const [choices, setChoices] = useState<{ slug: string; name: string }[]>([]);

  const signIn = (slug = orgKey) =>
    run(async () => {
      try {
        const me = await staffApi<Me>("/auth/login", "POST", { ...form, ...(slug && { orgSlug: slug }) });
        forgetAll();
        go(safeNext(me));
      } catch (e) {
        if (e instanceof SendError && e.code === "choose_org") return setChoices(e.extra?.orgs as typeof choices);
        throw e;
      }
    }, slug);

  return (
    <AuthFrame title="Staff sign in" text={org ? `For ${org.name} managers and technicians.` : "For managers and technicians."} home={base || "/"}
      foot={<>Reporting a broken tap? You do not need an account. <Link href={base || "/find"} className={inline}>Report a tap</Link></>}>
      {choices.length > 0 ? (
        <>
          <p className="text-[17px] font-medium">Choose an organization</p>
          {choices.map((c) => (
            <button key={c.slug} type="button" disabled={busy} aria-busy={doing === c.slug} onClick={() => signIn(c.slug)} className={`${second} justify-between!`}>
              {c.name}
              <Icon name="next" size={18} />
            </button>
          ))}
          <ErrorText>{error}</ErrorText>
        </>
      ) : (
        <form onSubmit={submit(() => signIn())} className="flex flex-col gap-4">
          <TextField label="Email" type="email" autoComplete="username" required placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <TextField label="Password" type="password" autoComplete="current-password" required placeholder="Your password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <Link href="/forgot" className={`${link} self-end`}>Forgot password?</Link>
          <ErrorText>{error}</ErrorText>
          <button type="submit" disabled={busy} aria-busy={busy} className={main}>{busy ? "Signing in..." : "Sign in"}</button>
          {org?.features.includes("techSignup") && (
            <Link href={`${base}/join`} className={second}>I am a new technician</Link>
          )}
        </form>
      )}
    </AuthFrame>
  );
}

function CodeField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative">
      <div aria-hidden="true" className="flex gap-[7px]">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className={`flex h-[62px] min-w-0 flex-1 items-center justify-center rounded-[20px] border-2 bg-field text-[26px] font-medium ${i === value.length ? "border-night" : "border-field"}`}>{value[i]}</span>
        ))}
      </div>
      <input aria-label="Code from the email" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
        className="absolute inset-0 w-full text-base opacity-0" />
    </div>
  );
}

const passwordHint = `At least ${MIN_PASSWORD} characters.`;

export function Join({ org, base, orgKey }: { org: PublicOrg; base: string; orgKey: string }) {
  const { busy, error, run, go } = useAction();
  const [form, setForm] = useState({ fullName: "", email: "", password: "" });
  const [areaKeys, setAreaKeys] = useState<string[]>([]);
  const [codeId, setCodeId] = useState("");
  const [code, setCode] = useState("");
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  const start = () => run(async () => setCodeId((await staffApi<{ id: string }>("/auth/signup", "POST", { ...form, areaKeys, orgSlug: orgKey })).id));
  const verify = () =>
    run(async () => {
      const me = await staffApi<Me>("/auth/verify-email", "POST", { id: codeId, code });
      forgetAll();
      go(homeFor(me));
    });

  if (codeId) {
    return (
      <AuthFrame title="Check your email" text={`We sent a code to ${form.email}. It works for 10 minutes.`} home={base || "/"}>
        <form onSubmit={submit(verify)} className="flex flex-col gap-4">
          <CodeField value={code} onChange={setCode} />
          <ErrorText>{error}</ErrorText>
          <button type="submit" disabled={busy} aria-busy={busy} className={main}>Continue</button>
          <button type="button" onClick={() => (setCodeId(""), setCode(""))} className={`${second} cursor-pointer`}>Change my email or send a new code</button>
        </form>
      </AuthFrame>
    );
  }
  return (
    <AuthFrame title="Join the repair team" text={`Your ${org.name} manager approves you, then new jobs come to your phone.`} home={base || "/"}
      foot={<>Already have an account? <Link href={`${base}/login`} className={inline}>Sign in</Link></>}>
      <form onSubmit={submit(start)} className="flex flex-col gap-4">
        <TextField label="Your name" autoComplete="name" required value={form.fullName} onChange={set("fullName")} />
        <TextField label="Email" type="email" autoComplete="username" required placeholder="you@example.com" value={form.email} onChange={set("email")} />
        <TextField label="Password" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD} hint={passwordHint} value={form.password} onChange={set("password")} />
        <fieldset>
          <legend className="mb-2 pl-1 text-sm font-medium">Which areas do you cover?</legend>
          <AreaChips areas={org.areas} value={areaKeys} onChange={setAreaKeys} />
        </fieldset>
        <ErrorText>{error}</ErrorText>
        <button type="submit" disabled={busy} aria-busy={busy} className={main}>Send me a code</button>
      </form>
    </AuthFrame>
  );
}

export function AreaChips({ areas, value, onChange }: { areas: { key: string; name: string }[]; value: string[]; onChange: (keys: string[]) => void }) {
  if (areas.length === 0) return <p className="pl-1 text-[15px] text-muted">No areas yet. The owner adds them in Settings.</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {areas.map((a) => {
        const on = value.includes(a.key);
        return (
          <button key={a.key} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((k) => k !== a.key) : [...value, a.key])} className={chip(on)}>
            {a.name}
          </button>
        );
      })}
    </div>
  );
}

export function Forgot() {
  const { busy, error, run, go } = useAction();
  const [email, setEmail] = useState("");
  const [codeId, setCodeId] = useState("");
  const [form, setForm] = useState({ code: "", password: "" });
  if (!codeId) {
    return (
      <AuthFrame title="Forgot your password?" text="We will email you a code to choose a new one." home="/">
        <form onSubmit={submit(() => run(async () => setCodeId((await staffApi<{ id: string }>("/auth/forgot", "POST", { email })).id)))} className="flex flex-col gap-4">
          <TextField label="Email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <ErrorText>{error}</ErrorText>
          <button type="submit" disabled={busy} aria-busy={busy} className={main}>Send me a code</button>
          <Link href="/login" className={second}>Back to sign in</Link>
        </form>
      </AuthFrame>
    );
  }
  return (
    <AuthFrame title="Choose a new password" text={`If ${email} has an account, a code is on its way. It works for 10 minutes.`} home="/">
      <form onSubmit={submit(() => run(async () => (await staffApi("/auth/reset", "POST", { id: codeId, ...form }), go("/login"))))} className="flex flex-col gap-4">
        <CodeField value={form.code} onChange={(code) => setForm({ ...form, code })} />
        <TextField label="New password" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD} hint={`${passwordHint} You will be signed out everywhere else.`} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <ErrorText>{error}</ErrorText>
        <button type="submit" disabled={busy} aria-busy={busy} className={main}>Save new password</button>
      </form>
    </AuthFrame>
  );
}

type Invite = { email: string; role: "org_owner" | "manager" | "technician"; orgName: string; hasAccount: boolean };
const ROLE_TEXT = { org_owner: "the owner", manager: "a manager", technician: "a technician" };

export function AcceptInvite({ token }: { token: string }) {
  const { data: invite, error: missing, reload } = useApi<Invite>(`/auth/invites/${encodeURIComponent(token)}`);
  const { busy, error, run, go } = useAction();
  const [form, setForm] = useState({ fullName: "", password: "" });
  if (!invite && missing?.code === "not_found") {
    return (
      <AuthFrame title="This invite does not work" text="It may be used already, or older than 7 days. Ask for a new link." home="/">
        <Link href="/login" className={main}>Go to sign in</Link>
      </AuthFrame>
    );
  }
  if (!invite) return <Loading error={missing} retry={reload}><FullPage /></Loading>;
  const accept = () =>
    run(async () => {
      const me = await staffApi<Me>(`/auth/invites/${encodeURIComponent(token)}/accept`, "POST", invite.hasAccount ? { password: form.password } : form);
      forgetAll();
      go(homeFor(me));
    });
  return (
    <AuthFrame title={`Join ${invite.orgName}`} home="/"
      text={invite.hasAccount ? `You were invited as ${ROLE_TEXT[invite.role]}. Enter the password you already use for ${invite.email}.` : `You were invited as ${ROLE_TEXT[invite.role]}. Choose a password for ${invite.email}.`}>
      <form onSubmit={submit(accept)} className="flex flex-col gap-4">
        <input type="email" name="username" autoComplete="username" value={invite.email} readOnly hidden />
        {!invite.hasAccount && <TextField label="Your name" autoComplete="name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />}
        <TextField label="Password" type="password" required autoComplete={invite.hasAccount ? "current-password" : "new-password"} hint={invite.hasAccount ? undefined : passwordHint}
          value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <ErrorText>{error}</ErrorText>
        <button type="submit" disabled={busy} aria-busy={busy} className={main}>Join the team</button>
      </form>
    </AuthFrame>
  );
}
