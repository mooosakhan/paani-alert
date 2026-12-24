"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { possibleFeatures, PRESET_PROBLEMS, textOn, type Feature, type Kind, type OrgSettings, type PlatformOrg } from "@paani/shared";
import { staffApi, useAction, useApi } from "@/lib/staff";
import { ErrorText, Icon, Logo, Tag, outlineButton, primaryButton } from "../ui";
import { Loading, Segments, StaleNote, TextField, fieldLabel } from "./kit";
import { FeatureEditor, KIND_TEXT, ProblemEditor, ScanPreview, type ProblemDraft } from "./OrgEditors";
import { ColorPick } from "./Plates";
import { useSignOut } from "./Shell";
import { InviteLink } from "./Team";

const COUNT = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

export function Orgs() {
  const { data, error } = useApi<{ orgs: PlatformOrg[] }>("/platform/orgs", 30_000);
  const signOut = useSignOut();
  if (!data) return <Loading error={error} />;
  const { orgs } = data;
  const thing = (o: PlatformOrg) => `${o.assets} ${o.kinds.length > 1 ? "points and trucks" : o.kinds[0] === "truck" ? (o.assets === 1 ? "tanker truck" : "tanker trucks") : o.assets === 1 ? "water point" : "water points"}`;
  return (
    <div className="min-h-dvh p-5 max-md:p-3">
      <header className="flex h-[76px] items-center justify-between rounded-full bg-white pr-2.5 pl-7 max-md:h-[68px] max-md:pl-5">
        <Logo />
        <span className="flex items-center gap-2">
          <button type="button" onClick={signOut} className="h-11 cursor-pointer px-3 text-base font-medium text-muted">Sign out</button>
          <span className="flex h-14 items-center rounded-full bg-night px-[26px] text-base font-medium whitespace-nowrap text-white max-sm:hidden">Platform owner</span>
        </span>
      </header>
      <main className="mx-auto max-w-[1200px] pt-[72px] pb-10 max-md:pt-9">
        <div className="flex flex-wrap items-end justify-between gap-[30px] max-md:px-2">
          <div>
            <h1 className="display text-[60px] max-md:text-[40px]">One product,<br />{(COUNT[orgs.length] ?? orgs.length).toString().toLowerCase()} {orgs.length === 1 ? "organization" : "organizations"}</h1>
            <p className="mt-4 text-lg leading-[1.45] text-muted max-md:text-base">Each has its own name, colour, problems and features. Nobody sees another organization.</p>
          </div>
          <Link href="/platform/orgs/new" className={primaryButton}><Icon name="plus" size={21} />Add an organization</Link>
        </div>
        <div className="mt-7"><StaleNote error={error} /></div>
        <div className="mt-3 overflow-x-auto rounded-[40px] bg-white px-8 pt-[18px] pb-5 max-md:rounded-[28px] max-md:px-5">
          <table className="w-full min-w-[760px] text-[17px]">
            <thead className="text-left text-sm text-muted"><tr>{["Organization", "Looks after", "Features on", "Open reports", "Late"].map((h) => <th key={h} className="py-3 pr-4 font-normal">{h}</th>)}</tr></thead>
            <tbody>
              {orgs.map((o) => (
                <tr key={o.id}>
                  <th className="py-3 pr-4 text-left font-normal">
                    <Link href={`/platform/orgs/${o.id}`} className="flex items-center gap-4">
                      <span className="flex size-[60px] flex-none items-center justify-center rounded-[20px]" style={{ background: o.brandColor, color: textOn(o.brandColor) }}><Icon name={o.kinds.includes("water_point") ? "drop" : "truck"} size={26} /></span>
                      <span><span className="block text-[19px] leading-tight font-medium tracking-[-0.02em]">{o.name}</span><span className="block text-[15px] leading-[1.45] text-muted">{o.domain ?? `/o/${o.slug}`}</span></span>
                    </Link>
                  </th>
                  <td className="pr-4">{thing(o)}</td>
                  <td className="pr-4">{o.featuresOn} of {o.featuresTotal}</td>
                  <td className="pr-4">{o.open}</td>
                  <td>{o.status === "suspended" ? <Tag big tone="quiet">Paused</Tag> : !o.hasOwner ? <Tag big tone="repair">Waiting for the owner</Tag> : o.status === "setup" ? <Tag big tone="repair">Setting up</Tag> : o.late ? <Tag big tone="broken">{o.late} late</Tag> : <Tag big tone="fixed">None late</Tag>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {orgs.length === 0 && <p className="py-6 text-muted">Add the first one to start.</p>}
        </div>
        <p className="mt-[22px] text-base leading-[1.45] text-muted max-md:px-2">You see counts here. Photos and phone numbers stay with each organization.</p>
      </main>
    </div>
  );
}

type Detail = { org: PlatformOrg; settings: OrgSettings };

export function OrgSetup({ id }: { id: string }) {
  const fresh = id === "new";
  const { data, error, reload } = useApi<Detail>(fresh ? null : `/platform/orgs/${id}`);
  if (fresh) return <Editor />;
  if (!data) return <Loading error={error} />;
  return <Editor detail={data} reload={reload} />;
}

const presets = (kinds: Kind[]): ProblemDraft[] => kinds.flatMap((k) => PRESET_PROBLEMS[k]);

function Editor({ detail, reload }: { detail?: Detail; reload?: () => Promise<void> }) {
  const router = useRouter();
  const s = detail?.settings;
  const [tab, setTab] = useState<"basics" | "features" | "problems">("basics");
  const [draft, setDraft] = useState({
    name: s?.name ?? "", slug: s?.slug ?? "", domain: s?.domain ?? "", brandColor: s?.brandColor ?? "#2459F2", kinds: s?.kinds ?? (["water_point"] as Kind[]), ownerEmail: "",
    allowed: s?.allowedFeatures ?? possibleFeatures(["water_point"]), problems: s ? (s.problems as ProblemDraft[]) : presets(["water_point"]),
  });
  const [slugTouched, setSlugTouched] = useState(!!s);
  const [invite, setInvite] = useState<{ path: string; emailed: boolean; email: string } | null>(null);
  const [done, setDone] = useState("");
  const { busy, error, run } = useAction();
  const change = (next: Partial<typeof draft>) => (setDone(""), setDraft((d) => ({ ...d, ...next })));
  const possible = possibleFeatures(draft.kinds);

  const toggleKind = (k: Kind) => {
    const kinds = draft.kinds.includes(k) ? draft.kinds.filter((x) => x !== k) : [...draft.kinds, k];
    if (kinds.length === 0) return;
    const added = possibleFeatures(kinds).filter((f) => !possible.includes(f));
    change({ kinds, problems: presets(kinds), allowed: [...draft.allowed.filter((f) => possibleFeatures(kinds).includes(f)), ...added] });
  };
  const problems = draft.problems.map(({ key, kind, label, targetHours, isOn, isUnsafe, routing }) => ({ key, kind, label, targetHours, isOn, isUnsafe, routing }));

  const save = () =>
    run(async () => {
      if (!detail) {
        const made = await staffApi<{ invite: { path: string; emailed: boolean } }>("/platform/orgs", "POST", {
          name: draft.name, slug: draft.slug, domain: draft.domain.trim() || null, brandColor: draft.brandColor, kinds: draft.kinds, features: draft.allowed, problems, ownerEmail: draft.ownerEmail,
        });
        setInvite({ ...made.invite, email: draft.ownerEmail });
      } else {
        await staffApi(`/platform/orgs/${detail.org.id}`, "PATCH", {
          name: draft.name, allowedFeatures: draft.allowed, problems,
          ...(draft.brandColor !== s!.brandColor && { brandColor: draft.brandColor }), ...((draft.domain.trim() || null) !== s!.domain && { domain: draft.domain.trim() || null }),
        });
        await reload!();
        setDone("Saved");
      }
    });

  return (
    <div className="flex min-h-dvh gap-5 p-5 max-lg:flex-col max-md:p-3">
      <section className="flex min-w-0 flex-1 flex-col gap-6 rounded-[40px] bg-white px-12 pt-[30px] pb-10 max-md:rounded-[28px] max-md:p-4 max-md:pt-5">
        <div className="flex items-center gap-4">
          <Link href="/platform" aria-label="Back to organizations" className="flex size-12 flex-none items-center justify-center rounded-full bg-field"><Icon name="back" /></Link>
          <h1 className="display text-[34px] max-md:text-[26px]">{detail ? detail.settings.name : "Set up an organization"}</h1>
        </div>
        {invite ? (
          <InviteLink email={invite.email} path={invite.path} emailed={invite.emailed} onClose={() => router.push("/platform")} />
        ) : (
          <>
            <Segments wide label="Section" value={tab} onChange={setTab} options={[["basics", "Basics"], ["features", "Features"], ["problems", "Problems"]]} />
            {tab === "basics" && (
              <>
                <fieldset disabled={!!detail}>
                  <legend className={`mb-2 ${fieldLabel}`}>What do they look after?</legend>
                  <div className="grid grid-cols-2 gap-3">
                    {(Object.keys(KIND_TEXT) as Kind[]).map((k) => (
                      <button key={k} type="button" aria-pressed={draft.kinds.includes(k)} onClick={() => toggleKind(k)}
                        className={`flex flex-col rounded-[26px] border-2 p-[18px] text-left ${detail ? "" : "cursor-pointer"} ${draft.kinds.includes(k) ? "border-night" : "border-[#E6E9EC] text-muted"}`}>
                        <Icon name={k === "truck" ? "truck" : "drop"} size={30} />
                        <b className="mt-3 text-[17px] leading-[1.35] font-medium">{KIND_TEXT[k][0]}</b>
                        <span className="mt-0.5 text-sm leading-snug text-muted">{KIND_TEXT[k][1]}</span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-sm text-muted">{detail ? "This cannot change after setup." : "Choose one or both. This decides which features and problems they can use."}</p>
                </fieldset>
                <TextField label="Organization name" maxLength={60} value={draft.name}
                  onChange={(e) => change({ name: e.target.value, ...(!slugTouched && { slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) }) })} />
                <TextField label="Short address" maxLength={40} disabled={!!detail} value={draft.slug} onChange={(e) => (setSlugTouched(true), change({ slug: e.target.value }))} hint={`${window.location.host}/o/${draft.slug || "name"}`} />
                <TextField label="Their own web address (optional)" placeholder="water.example.com" value={draft.domain} onChange={(e) => change({ domain: e.target.value })} hint="Their QR plates open this address. Connect it in Vercel and DNS too." />
                <ColorPick label="Colour" value={draft.brandColor} onChange={(brandColor) => change({ brandColor })} />
                <p className="-mt-3 text-sm text-muted">Red, amber and teal are kept for broken, in repair and fixed.</p>
                {!detail && <TextField label="Owner's email" type="email" value={draft.ownerEmail} onChange={(e) => change({ ownerEmail: e.target.value })} placeholder="owner@example.com" hint="They choose their own password from the invite." />}
              </>
            )}
            {tab === "features" && <FeatureEditor kinds={draft.kinds} value={draft.allowed} onChange={(allowed) => change({ allowed })} />}
            {tab === "problems" && <ProblemEditor canAdd kinds={draft.kinds} value={draft.problems} onChange={(p) => change({ problems: p })} />}
            <ErrorText>{error}</ErrorText>
            <div className="flex items-center justify-between gap-4 pt-2 lg:mt-auto">
              <span role="status" className="text-[15px] text-muted">{done || `${draft.allowed.filter((f: Feature) => possible.includes(f)).length} of ${possible.length} features on`}</span>
              <button type="button" disabled={busy} onClick={save} className={primaryButton}>{detail ? "Save" : "Create and invite the owner"}</button>
            </div>
            {detail && <Access detail={detail} reload={reload!} onInvite={setInvite} />}
          </>
        )}
      </section>
      <ScanPreview org={{ ...draft, allowedFeatures: draft.allowed, features: detail ? draft.allowed.filter((f) => s!.features.includes(f) || !s!.allowedFeatures.includes(f)) : draft.allowed }} />
    </div>
  );
}

function Access({ detail: { org }, reload, onInvite }: { detail: Detail; reload: () => Promise<void>; onInvite: (i: { path: string; emailed: boolean; email: string }) => void }) {
  const [email, setEmail] = useState("");
  const [sure, setSure] = useState(false);
  const { busy, error, run } = useAction();
  const paused = org.status === "suspended";
  return (
    <div className="flex flex-col gap-4 border-t border-[#E6E9EC] pt-6">
      <form className="flex items-end gap-2.5" onSubmit={(e) => (e.preventDefault(), void run(async () => onInvite({ ...(await staffApi<{ path: string; emailed: boolean }>(`/platform/orgs/${org.id}/owner-invite`, "POST", { email })), email })))}>
        <div className="flex-1"><TextField label={org.hasOwner ? "Invite another owner" : "The owner has not joined yet. Invite again"} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="owner@example.com" /></div>
        <button type="submit" disabled={busy} className={`${outlineButton} h-[54px]! text-base!`}>Invite</button>
      </form>
      {sure ? (
        <div className="rounded-[28px] bg-field p-5">
          <p className="text-lg font-medium">Pause {org.name}?</p>
          <p className="mt-1 text-[15px] leading-[1.45] text-muted">Staff cannot sign in and new reports stop. Links to old reports still work, and nothing is deleted.</p>
          <div className="mt-3 flex gap-2.5">
            <button type="button" disabled={busy} onClick={() => run(async () => (await staffApi(`/platform/orgs/${org.id}/suspend`, "POST", {}), await reload(), setSure(false)))} className={`${primaryButton} h-[50px]! text-base!`}>Yes, pause it</button>
            <button type="button" onClick={() => setSure(false)} className={`${outlineButton} h-[50px]! bg-white! text-base!`}>Keep it running</button>
          </div>
        </div>
      ) : (
        <button type="button" disabled={busy} onClick={() => (paused ? run(async () => (await staffApi(`/platform/orgs/${org.id}/activate`, "POST", {}), await reload())) : setSure(true))} className={`${outlineButton} h-[50px]! self-start text-base!`}>
          {paused ? "Turn it on again" : "Pause this organization"}
        </button>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
