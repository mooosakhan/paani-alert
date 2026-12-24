"use client";

import { useState } from "react";
import type { OrgSettings } from "@paani/shared";
import { staffApi, useAction, useApi } from "@/lib/staff";
import { ErrorText, primaryButton } from "../ui";
import { Loading, PageHead, Segments, TextField, input, quiet } from "./kit";
import { FeatureEditor, ProblemEditor, ScanPreview, type ProblemDraft } from "./OrgEditors";
import { ColorPick } from "./Plates";
import { useStaff } from "./Shell";

export function Settings() {
  const { data, error } = useApi<OrgSettings>("/org/settings");
  if (!data) return <Loading error={error} />;
  return <Editor saved={data} />;
}

type Tab = "basics" | "areas" | "features" | "problems";
type AreaDraft = { key?: string; name: string };

function Editor({ saved }: { saved: OrgSettings }) {
  const { reload } = useStaff();
  const [tab, setTab] = useState<Tab>("basics");
  const [draft, setDraft] = useState<Omit<OrgSettings, "problems" | "areas"> & { problems: ProblemDraft[]; areas: AreaDraft[] }>(saved);
  const [area, setArea] = useState("");
  const [done, setDone] = useState(false);
  const { busy, error, run } = useAction();
  const change = (next: Partial<typeof draft>) => (setDone(false), setDraft({ ...draft, ...next }));
  const addArea = () => {
    if (area.trim()) change({ areas: [...draft.areas, { name: area.trim() }] });
    setArea("");
  };

  const save = () =>
    run(async () => {
      const { name, brandColor, features, areas, problems } = draft;
      // Purane test rang palette mein na hon to sirf badla hua rang bhejo
      const body = {
        name, features, ...(brandColor !== saved.brandColor && { brandColor }),
        areas: [...areas, ...(area.trim() ? [{ name: area.trim() }] : [])].map(({ key, name }) => ({ key, name })),
        problems: problems.map(({ key, kind, label, targetHours, isOn, isUnsafe, routing }) => ({ key, kind, label, targetHours, isOn, isUnsafe, routing })),
      };
      const after = await staffApi<OrgSettings>("/org/settings", "PATCH", body);
      setDraft(after);
      setArea("");
      setDone(true);
      await reload(); // rang aur menu foran badal jaye
    });

  return (
    <main className="flex min-w-0 flex-1 gap-5 max-xl:flex-col">
      <section className="min-w-0 flex-1">
        <PageHead title="Settings">Web address: {draft.domain ?? `${window.location.host}/o/${draft.slug}`}. Ask Paani Alert to change it, because your plates open it.</PageHead>
        <div className={"flex flex-col gap-6 rounded-[40px] bg-white p-9 max-md:rounded-[28px] max-md:p-4"}>
          <div className="overflow-x-auto"><Segments wide label="Section" value={tab} onChange={setTab} options={[["basics", "Basics"], ["areas", "Areas"], ["features", "Features"], ["problems", "Problems"]]} /></div>
          {tab === "basics" && (
            <>
              <TextField label="Organization name" maxLength={60} value={draft.name} onChange={(e) => change({ name: e.target.value })} />
              <ColorPick label="Colour" value={draft.brandColor} onChange={(brandColor) => change({ brandColor })} />
              <p className="-mt-3 text-sm leading-[1.45] text-muted">Red, amber and teal are kept for broken, in repair and fixed.</p>
            </>
          )}
          {tab === "areas" && (
            <div>
              <ul>
                {draft.areas.map((a, i) => (
                  <li key={a.key ?? `new-${i}`} className="flex items-center gap-2 py-1">
                    <input aria-label={`Area ${i + 1}`} maxLength={40} value={a.name} onChange={(e) => change({ areas: draft.areas.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} className={input} />
                    <button type="button" onClick={() => change({ areas: draft.areas.filter((_, j) => j !== i) })} className={quiet}>Remove</button>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex items-center gap-2">
                <input aria-label="New area" maxLength={40} placeholder="Add an area, for example: Korangi" value={area} onChange={(e) => (setDone(false), setArea(e.target.value))} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addArea())} className={input} />
                <button type="button" onClick={addArea} className={quiet}>Add</button>
              </div>
            </div>
          )}
          {tab === "features" && <FeatureEditor kinds={draft.kinds} allowed={draft.allowedFeatures} value={draft.features} onChange={(features) => change({ features })} />}
          {tab === "problems" && <ProblemEditor canAdd kinds={draft.kinds} value={draft.problems} onChange={(problems) => change({ problems })} />}
          <ErrorText>{error}</ErrorText>
          <div className="flex items-center justify-between gap-4 pt-2">
            <span role="status" className="font-medium text-fixed">{done && "Saved"}</span>
            <button type="button" disabled={busy} onClick={save} className={`${primaryButton} px-9!`}>Save</button>
          </div>
        </div>
      </section>
      <ScanPreview org={draft} />
    </main>
  );
}
