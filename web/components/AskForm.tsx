"use client";

import { PEOPLE_RANGES, type Kind, type PublicOrg } from "@paani/shared";
import Link from "next/link";
import { useState } from "react";
import { post, saveReport } from "@/lib/client";
import { useAction } from "@/lib/staff";
import { requestPath } from "./links";
import { AreaField, Segments, SelectField, TextField, fieldLabel, input } from "./staff/kit";
import { Actions, ErrorText, Icon, Screen, Sheet, TopBar, chip, primaryButton, roundLight } from "./ui";

export function AskForm({ org, base }: { org: PublicOrg; base: string }) {
  const [kind, setKind] = useState<Kind>(org.kinds[0]);
  const [areaKey, setAreaKey] = useState("");
  const [landmark, setLandmark] = useState("");
  const [place, setPlace] = useState<{ lat: number; lng: number } | null>(null);
  const [people, setPeople] = useState("");
  const [need, setNeed] = useState("");
  const [source, setSource] = useState("");
  const [phone, setPhone] = useState("");
  const [finding, setFinding] = useState(false);
  const { busy, error, setError, run, go } = useAction();
  const truck = kind === "truck";
  const choices = truck ? [] : org.offer.choices;

  const here = () => {
    if (!navigator.geolocation) return setError("We could not read your location. The landmark is enough.");
    setFinding(true);
    navigator.geolocation.getCurrentPosition(
      (p) => (setFinding(false), setError(""), setPlace({ lat: p.coords.latitude, lng: p.coords.longitude })),
      () => (setFinding(false), setError("We could not read your location. The landmark is enough.")),
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  };
  const send = () =>
    run(async () => {
      const { token } = await post<{ token: string }>(`/orgs/${org.slug}/requests`, { kind, areaKey: areaKey || undefined, landmark, people: people || undefined, need: choices.length ? need : "", source, phone, ...place });
      saveReport(org.slug, token, "requests");
      go(requestPath(base, token));
    });

  return (
    <Screen>
      <TopBar left={<Link href={base} aria-label="Back" className={roundLight}><Icon name="back" /></Link>} />
      <div className="px-5 pt-3.5 pb-0.5">
        <h1 className="display text-[32px]">{`Ask for a ${truck ? "water tanker" : org.offer.name}`}</h1>
        <p className="mt-[5px] text-base leading-[1.45] text-muted">Tell {org.name} where clean water is needed.</p>
      </div>
      <Sheet className="pt-5! sm:mb-5 sm:rounded-[36px]">
        <form className="flex flex-1 flex-col gap-3.5" onChange={() => error && setError("")} onSubmit={(e) => (e.preventDefault(), void send())}>
          {org.kinds.length > 1 && <Segments wide label="What do you need?" value={kind} onChange={setKind} options={[["water_point", org.offer.name[0].toUpperCase() + org.offer.name.slice(1)], ["truck", "Tanker"]]} />}
          {choices.length > 0 && (
            <div role="group" aria-label="What would help most?">
              <p className="px-1 pb-2 text-sm font-medium">What would help most?</p>
              <div className="flex flex-wrap gap-1.5">
                {choices.map((c) => <button key={c} type="button" aria-pressed={need === c} onClick={() => (setError(""), setNeed(c))} className={`${chip(need === c)} h-11! px-[15px]! text-[15px]!`}>{c}</button>)}
              </div>
            </div>
          )}
          <SelectField label="Area" value={areaKey} onChange={(e) => setAreaKey(e.target.value)}>
            <option value="">Choose an area</option>
            {org.areas.map((a) => <option key={a.key} value={a.key}>{a.name}</option>)}
          </SelectField>
          <div className="flex flex-col gap-[7px]">
            <label htmlFor="landmark" className={fieldLabel}>Closest landmark</label>
            <div className="flex gap-2">
              <input id="landmark" maxLength={120} value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="For example: near the school" className={input} />
              <button type="button" onClick={here} disabled={finding} aria-busy={finding} aria-label={place ? "Your location is added" : "Use my location"} className={`flex size-[54px] flex-none cursor-pointer items-center justify-center rounded-full text-white ${place ? "bg-fixed" : "bg-night"}`}><Icon name={place ? "check" : "directions"} size={20} /></button>
            </div>
            {place && <p role="status" className="pl-1 text-[13px] text-fixed">Your location is added.</p>}
          </div>
          <div role="group" aria-label="How many people would use it?">
            <p className="px-1 pb-2 text-sm font-medium">How many people would use it?</p>
            <div className="flex flex-wrap gap-1.5">
              {PEOPLE_RANGES.map((p) => <button key={p} type="button" aria-pressed={people === p} onClick={() => setPeople(p)} className={`${chip(people === p)} h-11! px-[15px]! text-[15px]!`}>{p}</button>)}
            </div>
          </div>
          <AreaField label="Where do people get water now?" maxLength={300} value={source} onChange={(e) => setSource(e.target.value)} placeholder="For example: a tanker, twice a week" className="h-[66px]" />
          <TextField label="Phone number" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="03XX XXXXXXX" hint="Only the manager sees it, to plan the visit." />
          <Actions>
            <ErrorText>{error}</ErrorText>
            <button type="submit" disabled={busy} aria-busy={busy} className={primaryButton}>{busy ? "Sending..." : "Send request"}</button>
          </Actions>
        </form>
      </Sheet>
    </Screen>
  );
}
