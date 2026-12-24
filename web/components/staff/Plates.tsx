"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BRAND_COLORS, type AssetRow, type Kind, type Me } from "@paani/shared";
import { parseCsv } from "@/lib/csv";
import { download, drawPlate, PLATE_SIZES, plateToPng, svgUrl, type PlateSize, type PlateWords } from "@/lib/plate";
import { staffApi, useAction, useApi } from "@/lib/staff";
import { ErrorText, Icon, SampleTag, Tag, nightButton, outlineButton, primaryButton } from "../ui";
import { Loading, PageHead, Segments, SelectField, StaleNote, TextField, card, fieldLabel, heading, input, page, quiet } from "./kit";
import { useOrg } from "./Shell";

type Data = { assets: AssetRow[]; nextCode: Partial<Record<Kind, string>> };
type Form = { id: string | null; kind: Kind; code: string; name: string; areaKey: string; loc: string; routeLabel: string; driverLabel: string };

// Plate par hamesha organization ka pakka address. Apna domain na ho to platform ka.
const siteOf = (org: NonNullable<Me["org"]>) => (org.domain ? `https://${org.domain}` : `${window.location.origin}/o/${org.slug}`);
const onlyHere = (site: string) => /^http:|localhost|127\.0\.0\.1/.test(site);

export function Plates() {
  const { data, error, reload } = useApi<Data>("/manage/assets");
  if (!data) return <Loading error={error} />;
  return <Maker data={data} error={error} reload={reload} />;
}

function Maker({ data, error: stale, reload }: { data: Data; error?: { message: string }; reload: () => Promise<void> }) {
  const org = useOrg();
  const { assets, nextCode } = data;
  const empty = (kind: Kind): Form => ({ id: null, kind, code: nextCode[kind] ?? "", name: "", areaKey: org.areas[0]?.key ?? "", loc: "", routeLabel: "", driverLabel: "" });
  const from = (a: AssetRow): Form => ({ id: a.id, kind: a.kind, code: a.code, name: a.name, areaKey: a.areaKey, loc: a.lat === null ? "" : `${a.lat}, ${a.lng}`, routeLabel: a.routeLabel ?? "", driverLabel: a.driverLabel ?? "" });
  const [form, setForm] = useState<Form>(() => {
    const wanted = new URLSearchParams(window.location.search).get("code");
    const found = wanted && assets.find((a) => a.code === wanted);
    if (found) return from(found);
    const blank = empty(org.kinds[0]);
    const area = new URLSearchParams(window.location.search).get("area"); // manzoor hui request se aaye
    return org.areas.some((a) => a.key === area) ? { ...blank, areaKey: area! } : blank;
  });
  const [look, setLook] = useState<{ words: PlateWords; size: PlateSize; color: string }>({ words: "both", size: "a5", color: org.brandColor });
  const [svg, setSvg] = useState("");
  const [message, setMessage] = useState("");
  const { busy, error, setError, run } = useAction();
  const truck = form.kind === "truck";
  const saved = assets.find((a) => a.id === form.id);
  const site = siteOf(org);
  const link = `${site}/p/${encodeURIComponent(form.code.trim().toUpperCase() || "CODE")}`;
  const local = onlyHere(site);

  useEffect(() => {
    let live = true;
    drawPlate({ link, code: form.code.toUpperCase(), name: form.name || (truck ? "Truck name" : "Point name"), kind: form.kind, ...look })
      .then((s) => live && setSvg(s))
      .catch((e) => console.error("plate failed", e));
    return () => void (live = false);
  }, [link, form.code, form.name, form.kind, truck, look]);

  const set = (key: keyof Form) => (e: { target: { value: string } }) => (setMessage(""), setForm({ ...form, [key]: e.target.value }));
  const pick = (f: Form) => (setMessage(""), setError(""), setForm(f), window.scrollTo({ top: 0, behavior: "smooth" }));

  const save = () =>
    run(async () => {
      const [lat, lng] = form.loc.split(/[,\s]+/).filter(Boolean).map(Number);
      const place = Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : {};
      const body = { name: form.name, areaKey: form.areaKey, ...(truck ? { routeLabel: form.routeLabel, driverLabel: form.driverLabel } : place) };
      const { asset } = form.id
        ? await staffApi<{ asset: AssetRow }>(`/manage/assets/${form.id}`, "PATCH", body)
        : await staffApi<{ asset: AssetRow }>("/manage/assets", "POST", { ...body, kind: form.kind, code: form.code });
      const request = new URLSearchParams(window.location.search).get("request");
      if (request && !form.id) await staffApi(`/manage/requests/${request}/asset`, "POST", { assetId: asset.id });
      await reload();
      setForm(from(asset));
      setMessage(`${asset.name} is saved. Now print the plate.`);
    });

  const here = () =>
    navigator.geolocation?.getCurrentPosition(
      (p) => (setError(""), setForm((f) => ({ ...f, loc: `${p.coords.latitude.toFixed(6)}, ${p.coords.longitude.toFixed(6)}` }))),
      () => setError("We could not read your location. Allow it in the browser, or type it."),
      { enableHighAccuracy: true, timeout: 15_000 },
    );

  const files = (type: "svg" | "png") => run(async () => download(type === "svg" ? new Blob([svg], { type: "image/svg+xml" }) : await plateToPng(svg), `${form.code}.${type}`));

  return (
    <main className={page}>
      <StaleNote error={stale} />
      <div className="flex gap-5 max-xl:flex-col">
        <section className="w-[460px] flex-none max-xl:w-full">
          <PageHead title={saved ? `Plate for ${saved.code}` : "Make a QR plate"}>
            {truck ? "Print it, fix it on the truck, and people can report from that truck." : "Print it, fix it beside the taps, and people can report from that point."}
          </PageHead>
          <form className={"flex flex-col gap-4 rounded-[40px] bg-white px-[22px] pt-[26px] pb-[22px] max-md:rounded-[28px] max-md:px-4"} onSubmit={(e) => (e.preventDefault(), void save())}>
            {org.kinds.length > 1 && !form.id && (
              <Segments wide label="What is it?" value={form.kind} onChange={(k) => pick(empty(k))} options={[["water_point", "Water point"], ["truck", "Truck"]]} />
            )}
            <TextField label={truck ? "Truck name" : "Point name"} required maxLength={80} value={form.name} onChange={set("name")} placeholder={truck ? "For example: Truck KHI-014" : "For example: Saddar Point 1"} />
            <div className="grid grid-cols-2 gap-2.5">
              <SelectField label="Area" value={form.areaKey} onChange={set("areaKey")}>{org.areas.map((a) => <option key={a.key} value={a.key}>{a.name}</option>)}</SelectField>
              <TextField label="Code" required maxLength={32} value={form.code} onChange={set("code")} disabled={!!form.id} title={form.id ? "The code is already on the plate" : undefined} />
            </div>
            {org.areas.length === 0 && <p className="pl-1 text-[15px] text-repair-text">Add an area in Settings first.</p>}
            {truck ? (
              <div className="grid grid-cols-2 gap-2.5">
                <TextField label="Route" maxLength={80} value={form.routeLabel} onChange={set("routeLabel")} placeholder="Korangi route" />
                <TextField label="Driver" maxLength={80} value={form.driverLabel} onChange={set("driverLabel")} placeholder="Driver 2" hint="People see this." />
              </div>
            ) : (
              <div>
                <div className="flex items-end gap-2.5">
                  <div className="flex-1"><TextField label="Location" value={form.loc} onChange={set("loc")} placeholder="Latitude, longitude" /></div>
                  <button type="button" onClick={here} className={`${nightButton} h-[54px]! px-[18px]! text-[15px]!`}><Icon name="directions" size={21} />Use my location</button>
                </div>
                <p className="px-1 pt-[7px] text-[13px] leading-[1.45] text-muted">This puts the pin on the map. Stand beside the taps when you press it.</p>
              </div>
            )}
            <Choice label="Words on the plate"><Segments wide label="Words on the plate" value={look.words} onChange={(words) => setLook({ ...look, words })} options={[["en", "English"], ["ur", "Urdu"], ["both", "Both"]]} /></Choice>
            <Choice label="Print size"><Segments wide label="Print size" value={look.size} onChange={(size) => setLook({ ...look, size })} options={(Object.keys(PLATE_SIZES) as PlateSize[]).map((k) => [k, PLATE_SIZES[k][0]] as const)} /></Choice>
            <ColorPick label="Plate colour" value={look.color} onChange={(color) => setLook({ ...look, color })} />
            <ErrorText>{error}</ErrorText>
            <button type="submit" disabled={busy || org.areas.length === 0} className={primaryButton}>{form.id ? "Save changes" : truck ? "Save truck" : "Save water point"}</button>
            {message && <p role="status" className="text-center text-[15px] font-medium text-fixed">{message}</p>}
            {local ? (
              <p className="rounded-[22px] bg-repair-bg px-5 py-3.5 text-[15px] leading-snug font-medium text-repair-text">This address only works on this computer. Print plates after the website is live.</p>
            ) : !form.id ? (
              <p className="text-center text-[15px] text-muted">Save it first, then download the plate.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {(["svg", "png"] as const).map((type) => (
                  <button key={type} type="button" disabled={!svg || busy} onClick={() => files(type)} className={`${outlineButton} h-[54px]! px-3! text-base!`}><Icon name="download" size={21} />Download {type.toUpperCase()}</button>
                ))}
              </div>
            )}
            {form.id && <button type="button" onClick={() => pick(empty(form.kind))} className={`${quiet} self-center`}>Add a new one</button>}
          </form>
        </section>
        <section aria-label="Preview" className="relative flex min-h-[760px] min-w-0 flex-1 flex-col items-center justify-center gap-6 overflow-hidden rounded-[40px] bg-primary px-6 pt-[150px] pb-10 max-md:min-h-0 max-md:rounded-[28px] max-md:pt-24">
          {!truck && <Image src="/images/wall.jpg" alt="" fill sizes="900px" className="object-cover object-[0_60%]" />}
          {!truck && <Image src="/images/kashi-strip.jpg" alt="" width={1600} height={200} className="absolute inset-x-0 top-0 h-[116px] w-full object-cover object-[0_0] max-md:h-16" />}
          {svg ? (
            <Image src={svgUrl(svg)} alt={`QR plate for ${form.name || form.code}`} unoptimized width={900} height={1200} style={{ width: { sticker: 300, a5: 380, a4: 450 }[look.size] }}
              className="relative h-auto max-w-full rounded-[14px] border-8 border-[#E3E8EB] bg-white shadow-[0_34px_60px_rgb(16_20_60/0.5)] transition-[width]" />
          ) : <div className="relative h-[506px] w-[380px] max-w-full rounded-[14px] bg-white" />}
          <p className="relative max-w-full rounded-full bg-[#F9F9F9]/92 px-4 py-[9px] text-center text-sm leading-[1.4] font-medium break-all">Opens {link}</p>
        </section>
      </div>
      <AllAssets assets={assets} onPick={(a) => pick(from(a))} reload={reload} />
    </main>
  );
}

const Choice = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex flex-col gap-[7px]"><span aria-hidden="true" className={fieldLabel}>{label}</span>{children}</div>
);

export function ColorPick({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <span className={fieldLabel}>{label}</span>
      <span className="flex gap-2 max-sm:gap-1">
        {BRAND_COLORS.map(([name, hex]) => (
          <button key={hex} type="button" aria-label={name} aria-pressed={value.toUpperCase() === hex} onClick={() => onChange(hex)}
            className={`size-11 cursor-pointer rounded-full border-5 border-white outline-2 -outline-offset-1 ${value.toUpperCase() === hex ? "outline-ink" : "outline-[#E6E9EC]"}`} style={{ background: hex }} />
        ))}
      </span>
    </div>
  );
}

function AllAssets({ assets, onPick, reload }: { assets: AssetRow[]; onPick: (a: AssetRow) => void; reload: () => Promise<void> }) {
  const org = useOrg();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ added: number; errors: { row: number; message: string }[] } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const { busy, error, run } = useAction();
  const area = (key: string) => org.areas.find((a) => a.key === key)?.name ?? key;
  const q = query.trim().toLowerCase();
  const shown = assets.filter((a) => !q || `${a.code} ${a.name} ${area(a.areaKey)}`.toLowerCase().includes(q));

  const load = (f: File) =>
    run(async () => {
      const rows = parseCsv(await f.text()).map((r) => ({
        kind: r.kind || org.kinds[0], code: r.code, name: r.name,
        areaKey: org.areas.find((a) => [a.key, a.name.toLowerCase()].includes((r.area ?? "").toLowerCase()))?.key ?? r.area ?? "",
        lat: r.lat ? Number(r.lat) : null, lng: r.lng ? Number(r.lng) : null, routeLabel: r.route || null, driverLabel: r.driver || null,
      }));
      setResult(await staffApi("/manage/assets/import", "POST", { rows }));
      await reload();
    });

  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={`flex items-center gap-3 ${heading}`}>All {assets.length} {assets.some((a) => a.isSample) && <SampleTag />}</h2>
        <div className="flex flex-wrap gap-2.5">
          <input type="search" aria-label="Search" placeholder="Search a name or code" value={query} onChange={(e) => setQuery(e.target.value)} className={`${input} w-[260px]! max-sm:w-full!`} />
          <input ref={file} type="file" accept=".csv,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void load(f); }} />
          <button type="button" disabled={busy} onClick={() => file.current?.click()} className={`${outlineButton} h-[54px]! text-base!`}>{busy ? "Adding..." : "Add from a CSV file"}</button>
        </div>
      </div>
      <p className="mt-2 text-sm text-muted">CSV columns: code, name, area, {org.kinds.includes("water_point") ? "lat, lng" : "route, driver"}.</p>
      <ErrorText>{error}</ErrorText>
      {result && (
        <div role="status" className="mt-3 rounded-[22px] bg-field px-5 py-3.5 text-[15px]">
          <p className="font-medium">{result.added} added{result.errors.length > 0 && `, ${result.errors.length} not added`}</p>
          {result.errors.slice(0, 8).map((e) => <p key={e.row} className="text-muted">Row {e.row + 1}: {e.message}</p>)}
        </div>
      )}
      <ul className="mt-4 flex flex-col gap-2">
        {shown.slice(0, 200).map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-[26px] bg-field py-2 pr-2 pl-5">
            <span className="w-24 font-medium">{a.code}</span>
            <span className="min-w-[160px] flex-1 truncate">{a.name}</span>
            <span className="w-36 text-[15px] text-muted">{area(a.areaKey)}</span>
            {!a.isActive && <Tag tone="white">Off</Tag>}
            <button type="button" disabled={busy} onClick={() => run(async () => (await staffApi(`/manage/assets/${a.id}`, "PATCH", { isActive: !a.isActive }), await reload()))} className={`${quiet} text-muted`}>{a.isActive ? "Turn off" : "Turn on"}</button>
            <button type="button" onClick={() => onPick(a)} className="h-11 cursor-pointer rounded-full bg-white px-[18px] text-[15px] font-medium">Plate and details</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
