"use client";

import { useState } from "react";
import { FEATURE_TEXT, FEATURES, formatTarget, hasFeature, TARGETS, textOn, type Feature, type Kind, type OrgSettings, type Problem } from "@paani/shared";
import { Icon } from "../ui";
import { Segments, Switch, input, quiet } from "./kit";

// Super admin (Set up an organization) aur owner (Settings) dono yehi chalate hain.

export const KIND_TEXT: Record<Kind, [string, string]> = {
  water_point: ["Water points", "Taps, RO plants and tanks. They stay in one place."],
  truck: ["Tanker trucks", "They move, so the plate goes on the truck."],
};

export function FeatureEditor({ kinds, allowed, value, onChange }: { kinds: Kind[]; allowed?: Feature[]; value: Feature[]; onChange: (f: Feature[]) => void }) {
  return (
    <ul className="divide-y divide-[#E6E9EC]">
      <li className="flex items-center gap-4 py-2.5">
        <span className="flex-1"><b className="block text-base leading-[1.4] font-medium">Reports and tracking</b><span className="text-sm text-muted">Send a photo, follow the repair. Always on.</span></span>
        <Switch label="Reports and tracking" on disabled onChange={() => {}} />
      </li>
      {(Object.keys(FEATURES) as Feature[]).map((f) => {
        const fits = (FEATURES[f] as readonly Kind[]).some((k) => kinds.includes(k));
        const given = !allowed || allowed.includes(f);
        const [title, text] = FEATURE_TEXT[f];
        return (
          <li key={f} className={`flex items-center gap-4 py-2.5 ${fits && given ? "" : "text-muted"}`}>
            <span className="flex-1">
              <b className="block text-base leading-[1.4] font-medium">{title}</b>
              <span className="text-sm text-muted">{!fits ? "Only for water points." : !given ? "Ask Paani Alert to turn this on for you." : text}</span>
            </span>
            <Switch label={title} on={fits && given && value.includes(f)} disabled={!fits || !given} onChange={(on) => onChange(on ? [...value, f] : value.filter((x) => x !== f))} />
          </li>
        );
      })}
    </ul>
  );
}

export type ProblemDraft = Pick<Problem, "kind" | "label" | "targetHours" | "isOn" | "isUnsafe" | "routing"> & { key?: string };

export function ProblemEditor({ kinds, value, onChange, canAdd }: { kinds: Kind[]; value: ProblemDraft[]; onChange: (p: ProblemDraft[]) => void; canAdd?: boolean }) {
  const [adding, setAdding] = useState("");
  const [kind, setKind] = useState<Kind>(kinds[0]);
  const set = (p: ProblemDraft, change: Partial<ProblemDraft>) => onChange(value.map((x) => (x === p ? { ...x, ...change } : x)));
  const add = () => {
    if (!adding.trim()) return;
    onChange([...value, { kind, label: adding.trim(), targetHours: kind === "truck" ? 24 : 72, isOn: true, isUnsafe: false, routing: "auto" }]);
    setAdding("");
  };
  return (
    <div>
      <p className="pb-2 text-[15px] leading-[1.45] text-muted">Each problem has its own target, because a late truck cannot wait 3 days. Old reports keep the target they started with.</p>
      <ul className="divide-y divide-[#E6E9EC]">
        {value.filter((p) => kinds.includes(p.kind)).map((p, i) => (
          <li key={p.key ?? `new-${i}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5">
            <span className="min-w-[130px] flex-1">
              <b className={`block text-base leading-[1.4] font-medium ${p.isOn ? "" : "text-muted"}`}>{p.label}</b>
              <span className="text-sm text-muted">{p.kind === "truck" ? "Truck" : "Water point"}{p.isUnsafe && ", do not drink"}{p.routing === "manager_only" && ", manager only"}</span>
            </span>
            <select aria-label={`Target for ${p.label}`} value={p.targetHours} onChange={(e) => set(p, { targetHours: Number(e.target.value) })} className="h-11 rounded-full bg-field pr-11 pl-4 text-[15px] font-medium">
              {[...new Set([...TARGETS, p.targetHours])].sort((a, b) => a - b).map((h) => <option key={h} value={h}>{formatTarget(h)}</option>)}
            </select>
            <Switch label={p.label} on={p.isOn} onChange={(isOn) => set(p, { isOn })} />
          </li>
        ))}
      </ul>
      {canAdd && (
        <div className="mt-3 flex flex-wrap items-center gap-2.5 border-t border-[#E6E9EC] pt-4">
          {kinds.length > 1 && <Segments label="Kind" value={kind} onChange={setKind} options={[["water_point", "Water point"], ["truck", "Truck"]]} />}
          <input aria-label="New problem" maxLength={40} placeholder="Add a problem, for example: Bad smell" value={adding} onChange={(e) => setAdding(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())} className={`${input} flex-1`} />
          <button type="button" onClick={add} className={quiet}>Add</button>
        </div>
      )}
    </div>
  );
}

type PreviewOrg = Pick<OrgSettings, "name" | "brandColor" | "kinds" | "allowedFeatures" | "features"> & { problems: ProblemDraft[] };

export function ScanPreview({ org }: { org: PreviewOrg }) {
  const [see, setSee] = useState<Kind>(org.kinds[0]);
  const kind = org.kinds.includes(see) ? see : org.kinds[0];
  const problems = org.problems.filter((p) => p.kind === kind && p.isOn);
  const style = { background: org.brandColor, color: textOn(org.brandColor) };
  return (
    <section aria-label="Preview" className="flex min-w-0 flex-1 flex-col items-center justify-center gap-[18px] rounded-[40px] bg-tint px-6 py-10 max-md:rounded-[28px] max-md:px-3 max-md:py-6">
      {org.kinds.length > 1 && <Segments label="Preview of" value={kind} onChange={setSee} options={[["water_point", "Water point"], ["truck", "Truck"]]} />}
      <div className="flex h-[690px] w-[340px] max-w-full flex-col overflow-hidden rounded-[46px] border-[9px] border-ink bg-page p-2">
        <div style={style} className="flex h-[190px] flex-none flex-col justify-between rounded-[30px] p-5">
          <p className="truncate text-[15px] font-medium">{org.name || "Organization name"}</p>
          <Icon name={kind === "truck" ? "truck" : "drop"} size={58} stroke={1.2} />
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 px-1.5 pt-4 pb-1.5">
          <div>
            <p className="text-[25px] leading-[1.12] font-medium tracking-[-0.035em]">{kind === "truck" ? "Truck KHI-014" : "Korangi Point 1"}</p>
            <p className="mt-1 text-sm leading-[1.45] text-muted">{kind === "truck" ? "Korangi route. Driver 2" : "Korangi. Point PA-001"}</p>
          </div>
          <div className="flex min-h-0 flex-wrap content-start gap-[7px] overflow-hidden">{problems.map((p) => <span key={p.key ?? p.label} className="rounded-full bg-white px-[13px] py-2 text-sm leading-[1.2] font-medium">{p.label}</span>)}</div>
          {problems[0] && <p className="text-sm leading-[1.45] text-muted">{problems[0].label}: our target is {formatTarget(problems[0].targetHours)}.</p>}
          <div className="mt-auto flex flex-col gap-2 text-center text-base font-medium">
            <span style={style} className="flex h-[50px] items-center justify-center rounded-full">{kind === "truck" ? "Report a problem" : "Take a photo"}</span>
            {hasFeature(org, "requests", kind) && <span className="flex h-10 items-center justify-center rounded-full bg-soft text-sm inset-ring inset-ring-edge">{kind === "truck" ? "Ask for a tanker" : "Ask for a new plant"}</span>}
            {hasFeature(org, "publicMap", kind) && <span className="flex h-10 items-center justify-center rounded-full bg-soft text-sm inset-ring inset-ring-edge">Open the map</span>}
          </div>
        </div>
      </div>
      <p className="text-[15px] text-muted">What people see after a scan</p>
    </section>
  );
}
