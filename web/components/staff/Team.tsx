"use client";

import { useState } from "react";
import type { TeamMember, TeamPage } from "@paani/shared";
import { staffApi, useAction, useApi } from "@/lib/staff";
import { ErrorText, Icon, Tag, nightButton, outlineButton, primaryButton } from "../ui";
import { AreaChips } from "./AuthPages";
import { PageBones } from "./bones";
import { Avatar, Loading, PageHead, Segments, StaleNote, TextField, card, heading, page, quiet } from "./kit";
import { useOrg, useStaff } from "./Shell";

type Role = "org_owner" | "manager" | "technician";
const ROLE = { org_owner: "Owner", manager: "Manager", technician: "Technician" };

export function Team() {
  const { me } = useStaff();
  const org = useOrg();
  const { data, error, reload } = useApi<TeamPage>("/manage/team", 20_000);
  const [inviting, setInviting] = useState(false);
  const { busy, doing, error: failed, run } = useAction();
  if (!data) return <Loading error={error} retry={reload}><PageBones /></Loading>;

  const names = (keys: string[]) => org.areas.filter((a) => keys.includes(a.key)).map((a) => a.name).join(", ") || "No area";
  const techs = data.team.filter((t) => t.role === "technician");
  const pending = techs.filter((t) => t.status === "pending");
  const active = techs.filter((t) => t.status === "active");
  const off = techs.filter((t) => t.status === "disabled");
  const office = data.team.filter((t) => t.role !== "technician");
  const gaps = org.areas.filter((a) => !active.some((t) => t.areaKeys.includes(a.key)));
  // Jo button dabaya sirf wahi ghoome
  const change = (t: TeamMember, body: object, key = "") => run(async () => (await staffApi(`/manage/team/${t.id}`, "PATCH", body), await reload()), t.id + key);

  return (
    <main className={page}>
      <PageHead title={gaps.length ? `${gaps.length} of ${org.areas.length} areas have no technician` : "Every area has a technician"}
        side={<button type="button" onClick={() => setInviting(true)} className={`${primaryButton} h-[50px]! text-base!`}><Icon name="plus" size={20} />Invite someone</button>}>
        New reports go to the technician who covers that area. With nobody there, they wait for you.
      </PageHead>
      <StaleNote error={error} />
      <ErrorText>{failed}</ErrorText>
      {inviting && <InviteForm owner={me.role === "org_owner"} onClose={() => setInviting(false)} onDone={reload} />}

      {pending.map((t) => (
        <section key={t.id} className="flex flex-wrap items-end justify-between gap-5 rounded-[40px] bg-primary py-[26px] pr-[26px] pl-[30px] text-on-primary max-md:rounded-[28px] max-md:p-5">
          <div className="min-w-0">
            <h2 className="text-lg leading-[1.2] font-medium tracking-[-0.025em]">Waiting for your approval</h2>
            <div className="mt-[22px] flex items-center gap-4">
              <span className="flex size-16 flex-none items-center justify-center rounded-full bg-white text-ink"><Icon name="person" size={28} /></span>
              <span className="min-w-0">
                <span className="block truncate text-[28px] leading-[1.15] font-medium tracking-[-0.035em]">{t.name}</span>
                <span className="mt-0.5 block text-base leading-[1.4]">Wants to cover {names(t.areaKeys)}. {t.email}</span>
              </span>
            </div>
          </div>
          <div className="flex gap-2.5">
            <button type="button" disabled={busy} aria-busy={doing === `${t.id}no`} onClick={() => change(t, { status: "declined" }, "no")} className={`${outlineButton} bg-white! inset-ring-0!`}>Decline</button>
            <button type="button" disabled={busy} aria-busy={doing === t.id} onClick={() => change(t, { status: "active" })} className={nightButton}>Approve</button>
          </div>
        </section>
      ))}

      <div className="flex gap-3 max-xl:flex-col">
        <section className={`${card} min-w-0 flex-[1.9] xl:rounded-[40px]`}>
          <h2 className={`${heading} mb-3`}>Repair team</h2>
          {active.length === 0 && <p className="mt-3 text-[17px] text-muted">Nobody yet. Invite your first technician.</p>}
          <div aria-hidden="true" className={`${ROW} text-sm text-muted max-md:hidden`}>{["Technician", "Area", "Today", "Open", "Fixed", ""].map((h) => <span key={h}>{h}</span>)}</div>
          <ul>
            {active.map((t) => <Member key={t.id} t={t} names={names} busy={busy} doing={doing?.startsWith(t.id) ? doing.slice(t.id.length) : null} onChange={(body, key) => change(t, body, key)} />)}
          </ul>
          {off.length > 0 && (
            <>
              <h3 className="mt-5 text-sm text-muted">No access</h3>
              <ul>
                {off.map((t) => (
                  <li key={t.id} className="flex items-center gap-3.5 py-3">
                    <span className="min-w-0 flex-1 truncate text-[17px]">{t.name}</span>
                    <button type="button" disabled={busy} aria-busy={doing === t.id} onClick={() => change(t, { status: "active" })} className={`${quiet} loose`}>Give access again</button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
        <div className="flex min-w-[320px] flex-1 flex-col gap-3 max-sm:min-w-0">
          {gaps.length > 0 && (
            <section className="flex flex-1 flex-col rounded-[40px] bg-night px-[30px] py-7 text-white max-md:rounded-[28px] max-md:p-5">
              <h2 className={`${heading} mb-[22px]`}>Areas with nobody</h2>
              <div className="flex flex-wrap gap-2">{gaps.map((a) => <span key={a.key} className="flex h-11 items-center rounded-full bg-[#2A3036] px-[18px] text-base">{a.name}</span>)}</div>
              <p className="mt-auto flex items-end gap-2.5 pt-9">
                <span className="text-[120px] leading-[0.8] tracking-[-0.06em]">{gaps.length}</span>
                <span className="text-[17px] leading-[1.3] text-[#A9B3BA]">{gaps.length === 1 ? "area" : "areas"} where reports<br />wait for you</span>
              </p>
            </section>
          )}
          <section className={card}>
            <h2 className={`${heading} mb-1`}>Managers</h2>
            <ul>
              {office.map((t) => (
                <li key={t.id} className="flex items-center gap-3 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-base font-medium">{t.name}{t.isMe && " (you)"}</span>
                    <span className="block text-sm text-muted">{ROLE[t.role]}{t.status === "disabled" && ", no access"}</span>
                  </span>
                  {me.role === "org_owner" && !t.isMe && (
                    <button type="button" disabled={busy} aria-busy={doing === t.id} onClick={() => change(t, { status: t.status === "active" ? "disabled" : "active" })} className={`${quiet} loose`}>
                      {t.status === "active" ? "Remove" : "Give access"}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
          {data.invites.length > 0 && (
            <section className={card}>
              <h2 className={`${heading} mb-1`}>Invited</h2>
              <ul>
                {data.invites.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base font-medium">{i.email}</span>
                      <span className="block text-sm text-muted">{ROLE[i.role]}</span>
                    </span>
                    <button type="button" disabled={busy} aria-busy={doing === i.id} onClick={() => run(async () => (await staffApi(`/manage/invites/${i.id}`, "DELETE"), await reload()), i.id)} className={`${quiet} loose`}>Cancel</button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}

// Phone par aik ke neeche aik, laptop par table jaisa
const ROW = "flex flex-wrap items-center gap-x-4 gap-y-1.5 md:grid md:grid-cols-[1.4fr_1.2fr_116px_52px_52px_84px]";

function Member({ t, names, busy, doing, onChange }: { t: TeamMember; names: (keys: string[]) => string; busy: boolean; doing: string | null; onChange: (body: object, key: string) => Promise<boolean> }) {
  const org = useOrg();
  const [areas, setAreas] = useState<string[] | null>(null);
  return (
    <li>
      <div className={`${ROW} py-3.5 text-[17px]`}>
        <span className="flex min-w-0 items-center gap-3.5 max-md:w-full"><Avatar size={48} /><span className="truncate font-medium">{t.name}</span></span>
        <span className="min-w-0 text-base max-md:w-full max-md:text-muted">{names(t.areaKeys)}</span>
        <span><Tag big tone={t.isAvailable ? "fixed" : "quiet"}>{t.isAvailable ? "Available" : "Off today"}</Tag></span>
        <span>{t.openJobs}<span className="text-muted md:sr-only"> open</span></span>
        <span>{t.fixed30}<span className="text-muted md:sr-only"> fixed</span></span>
        <button type="button" aria-expanded={!!areas} onClick={() => setAreas(areas ? null : t.areaKeys)} className={`${quiet} justify-self-end max-md:ml-auto`}>{areas ? "Close" : "Change"}</button>
      </div>
      {areas && (
        <div className="rise mb-3 flex flex-col gap-3 rounded-[28px] bg-field p-5 [&_button[aria-pressed=false]]:bg-white">
          <p className="text-[15px] font-medium">Areas they cover</p>
          <AreaChips areas={org.areas} value={areas} onChange={setAreas} />
          <div className="flex flex-wrap gap-2.5">
            <button type="button" disabled={busy} aria-busy={doing === "areas"} onClick={async () => (await onChange({ areaKeys: areas }, "areas")) && setAreas(null)} className={`${primaryButton} h-[50px]! text-base!`}>Save areas</button>
            <button type="button" disabled={busy} aria-busy={doing === "off"} onClick={() => onChange({ status: "disabled" }, "off")} className={`${outlineButton} h-[50px]! text-base!`}>Remove access</button>
          </div>
          <p className="text-sm text-muted">Without access they are signed out now, and their open jobs go to someone else or to you.</p>
        </div>
      )}
    </li>
  );
}

// Link sirf aik dafa milta hai, is liye saaf likho
export function InviteLink({ email, path, emailed, onClose }: { email: string; path: string; emailed: boolean; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}${path}`;
  const text = `Join us on Paani Alert: ${url}`;
  return (
    <div className="flex flex-col gap-3">
      <h2 className={heading}>The invite is ready</h2>
      <p className="text-base leading-[1.45] text-muted">{emailed ? `We also tried to email it to ${email}.` : `Send this link to ${email} yourself.`} It works once, for 7 days. You will not see it again after you close this.</p>
      <p className="rounded-[22px] bg-field px-5 py-3.5 text-[15px] break-all select-all">{url}</p>
      <div className="flex flex-wrap gap-2.5">
        <button type="button" onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true), () => window.prompt("Copy this link", url))} className={`${primaryButton} h-[54px]! text-base!`}><Icon name={copied ? "check" : "copy"} size={18} />{copied ? "Copied" : "Copy link"}</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className={`${outlineButton} h-[54px]! text-base!`}>Send on WhatsApp</a>
        <button type="button" onClick={onClose} className={`${outlineButton} h-[54px]! text-base!`}>Done</button>
      </div>
    </div>
  );
}

function InviteForm({ owner, onClose, onDone }: { owner: boolean; onClose: () => void; onDone: () => Promise<void> }) {
  const org = useOrg();
  const { busy, error, run } = useAction();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("technician");
  const [areaKeys, setAreaKeys] = useState<string[]>([]);
  const [made, setMade] = useState<{ path: string; emailed: boolean } | null>(null);
  if (made) return <section className={card}><InviteLink email={email} {...made} onClose={onClose} /></section>;
  return (
    <form className={`${card} rise flex max-w-2xl flex-col gap-4`}
      onSubmit={(e) => (e.preventDefault(), void run(async () => {
        setMade(await staffApi("/manage/invites", "POST", { email, role, areaKeys: role === "technician" ? areaKeys : [] }));
        await onDone();
      }))}>
      <h2 className={heading}>Invite someone</h2>
      <TextField label="Email" type="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      {owner && <Segments wide label="Role" value={role} onChange={setRole} options={[["technician", "Technician"], ["manager", "Manager"], ["org_owner", "Owner"]]} />}
      {role === "technician" && (
        <div>
          <p className="mb-2 pl-1 text-sm font-medium">Areas they cover</p>
          <AreaChips areas={org.areas} value={areaKeys} onChange={setAreaKeys} />
        </div>
      )}
      <ErrorText>{error}</ErrorText>
      <div className="flex gap-2.5">
        <button type="submit" disabled={busy} aria-busy={busy} className={`${primaryButton} h-[54px]! text-base!`}>Make the invite link</button>
        <button type="button" onClick={onClose} className={`${outlineButton} h-[54px]! text-base!`}>Close</button>
      </div>
    </form>
  );
}
