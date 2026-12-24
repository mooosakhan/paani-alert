"use client";

import type { Pin, PinStatus, PublicMap as MapData, PublicOrg } from "@paani/shared";
import { formatHours, formatSpan } from "@paani/shared";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getPublic } from "@/lib/client";
import { BottomBar } from "./BottomBar";
import { assetPath } from "./links";
import { Spinner } from "./Loader";
import { PIN_PHOTO, PinMap } from "./PinMap";
import { Icon, Tag, TimeTicks, primaryButton, roundLight, roundNight } from "./ui";
import { Glass, type Water } from "./icons";

const TEXT = { running: ["Running", "fixed"], repair: ["In repair", "repair"], broken: ["Needs help", "broken"] } as const;
const SHOW: ["all" | PinStatus, string][] = [["all", "All"], ["running", "Running"], ["repair", "In repair"], ["broken", "Needs help"]];
const UNSAFE = "dirty_water";
const FINDING = "Finding you...";

const km = (a: { lat: number; lng: number }, b: Pin) => {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

// jobs: app mein staff ka login. Un points ke code jin par is technician ka kaam hai; report ka button nahi dikhta.
// app: Expo app ke andar. Wahan card aur buttons chhote, aur neeche ki patti app ki apni.
export function PublicMap({ org, base, first, app = false, jobs }: { org: PublicOrg; base: string; first: MapData; app?: boolean; jobs?: string[] }) {
  const [{ pins, now }, setData] = useState(first);
  const [show, setShow] = useState<"all" | PinStatus>("all");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(() => (first.pins.find((p) => jobs?.includes(p.code)) ?? first.pins.find((p) => p.open) ?? first.pins[0])?.id ?? null);
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") getPublic<MapData>(`/orgs/${org.slug}/map`).then(setData, () => {}); // purani haalat dikhti rahe
    }, 30_000);
    return () => clearInterval(timer);
  }, [org.slug]);

  // Jawab thori der dikh kar khud hat jata hai. "Finding you..." jawab aane tak rehta hai.
  useEffect(() => {
    if (!message || message === FINDING) return;
    const timer = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(timer);
  }, [message]);

  const q = query.trim().toLowerCase();
  const shown = pins.filter((p) => (show === "all" || p.status === show) && (!q || `${p.name} ${p.areaName} ${p.code}`.toLowerCase().includes(q)));
  const pin = shown.find((p) => p.id === picked) ?? (q || show !== "all" ? shown[0] : undefined);

  const closest = () => {
    if (!navigator.geolocation) return setMessage("This browser cannot share your location. Search by area instead.");
    setMessage(FINDING);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const here = { lat: coords.latitude, lng: coords.longitude };
        setMe(here); // sirf is phone par: hamare server ko nahi jata
        const near = pins.filter((p) => p.status !== "broken").sort((a, b) => km(here, a) - km(here, b))[0];
        setShow("all");
        setQuery("");
        setPicked(near?.id ?? null);
        setMessage(near ? "" : "No point is running right now.");
      },
      (e) => setMessage(e.code === 1 ? "Location is not allowed. Search by area instead." : "We could not find you. Try again, or search by area."),
      { timeout: 10_000 },
    );
  };

  return (
    <main className="relative h-dvh overflow-hidden bg-page">
      <h1 className="sr-only">{org.name} water points</h1>
      <div className="absolute inset-0"><PinMap pins={shown} selected={pin?.id ?? null} onSelect={setPicked} me={me} bottom={app ? 200 : 380} photos /></div>
      <div className={`absolute inset-x-3.5 z-10 flex flex-col sm:right-auto sm:w-[420px] ${app ? "top-2 gap-2" : "top-3.5 gap-2.5"}`}>
        <div className="flex gap-2">
          {!app && <Link href={base} aria-label={`Back to ${org.name}`} className={`${roundLight} size-[54px]! shadow-[0_6px_18px_rgba(16,20,24,.10)]`}><Icon name="back" /></Link>}
          <label className={`flex ${app ? "h-11" : "h-[54px]"} min-w-0 flex-1 items-center gap-2.5 rounded-full bg-white px-5 shadow-[0_6px_18px_rgba(16,20,24,.10)]`}>
            <Icon name="search" size={20} />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search water points" aria-label="Search water points" className="min-w-0 flex-1 bg-transparent text-base outline-none!" />
          </label>
          <button type="button" onClick={closest} aria-label="Show the closest working point" className={`${roundLight} ${app ? "size-11!" : "size-[54px]!"} shadow-[0_6px_18px_rgba(16,20,24,.10)]`}><Icon name="locate" /></button>
          {app && !jobs && <button type="button" onClick={openProfile} aria-label="Profile" className={`${roundLight} size-11! shadow-[0_6px_18px_rgba(16,20,24,.10)]`}><Icon name="person" /></button>}
        </div>
        <div role="group" aria-label="Show on the map" className="-mx-3.5 flex gap-[7px] overflow-x-auto px-3.5 pb-3 [scrollbar-width:none]">
          {SHOW.map(([key, text]) => (
            <button key={key} type="button" aria-pressed={show === key} onClick={() => setShow(key)} className={`${app ? "h-9 px-3.5 text-[13px]" : "h-11 px-4 text-sm"} flex-none cursor-pointer rounded-full font-medium shadow-[0_4px_14px_rgba(16,20,24,.09)] ${show === key ? "bg-night text-white" : "bg-white"}`}>{text}</button>
          ))}
        </div>
        {(message || shown.length === 0) && <p role="status" className="rise flex items-center gap-2.5 self-start rounded-full bg-white px-5 py-3 text-[15px] font-medium shadow-float">{message === FINDING && <Spinner className="text-primary" />}{message || "Nothing matches. Try another area."}</p>}
      </div>
      {pin && (app ? <AppPinCard key={pin.id} pin={pin} now={now} base={base} distance={me && km(me, pin)} jobs={jobs} /> : <PinCard key={pin.id} pin={pin} now={now} base={base} distance={me && km(me, pin)} />)}
      {!app && <BottomBar org={org} base={base} active="map" />}
    </main>
  );
}

const LEVEL: Record<PinStatus, Water> = { running: "full", repair: "low", broken: "dry" };

type CardProps = { pin: Pin; now: string; base: string; distance: number | null };
const directions = (pin: Pin) => `https://www.google.com/maps/dir/?api=1&destination=${pin.lat},${pin.lng}`;

// App ki apni profile screen kholta hai (mobile/components/WebPage.tsx)
function openProfile() {
  const app = (window as { ReactNativeWebView?: { postMessage: (text: string) => void } }).ReactNativeWebView;
  if (app) app.postMessage("profile");
  else window.parent.postMessage("profile", "*");
}

// App wala chhota card: do line aur aik button, taake naqsha dikhta rahe
function AppPinCard({ pin, now, base, distance, jobs }: CardProps & { jobs?: string[] }) {
  const open = pin.open;
  const left = open ? Date.parse(open.dueAt) - Date.parse(now) : 0;
  const unsafe = open?.problemKey === UNSAFE;
  return (
    <section aria-label={pin.name} className="rise absolute inset-x-3.5 bottom-[70px] z-10 mx-auto max-w-[452px] rounded-[26px] bg-white p-3 pt-5 shadow-[0_12px_34px_rgba(16,20,24,.13)]">
      <div className="flex items-center gap-3 pl-1.5">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[17px] leading-[1.25] font-medium tracking-[-0.02em]">{pin.name}</h2>
          <p className="mt-0.5 truncate text-[13px] leading-[1.35] text-muted">{pin.areaName}{distance === null ? `. Point ${pin.code}` : `, ${distance.toFixed(1)} km away`}</p>
        </div>
        <a href={directions(pin)} target="_blank" rel="noreferrer" aria-label="Directions" className={`${roundNight} size-11!`}><Icon name="directions" size={18} /></a>
      </div>
      <div className="mt-2.5 flex items-center gap-3 pl-1.5">
        <p className="min-w-0 flex-1 text-[13px] leading-[1.35] font-medium">
          <span className={`block truncate ${unsafe ? "text-broken" : ""}`}>{unsafe ? "Do not drink" : (open?.title ?? "No open report")}</span>
          {open && <span className={`block truncate ${left > 0 ? "text-muted" : "text-broken"}`}>{left > 0 ? `${formatHours(left)} left` : `${formatSpan(-left)} late`}</span>}
        </p>
        {(!jobs || jobs.includes(pin.code)) && (
          <Link href={assetPath(base, pin.code)} prefetch={!jobs} className={`${primaryButton} h-11! px-5! text-sm!`}>{jobs ? "Open your job" : unsafe ? "See the warning" : open ? "See the report" : "Report a problem"}</Link>
        )}
      </div>
      <span className="absolute -top-3 left-4 flex gap-1.5"><Tag tone={TEXT[pin.status][1]}>{TEXT[pin.status][0]}</Tag></span>
    </section>
  );
}

function PinCard({ pin, now, base, distance }: CardProps) {
  const open = pin.open;
  const left = open ? Date.parse(open.dueAt) - Date.parse(now) : 0;
  const unsafe = open?.problemKey === UNSAFE;
  const own = open?.photoUrl;
  const photos = [own ?? PIN_PHOTO[pin.status], "/images/station.jpg", "/images/wall.jpg"];
  return (
    <section aria-label={pin.name} className="rise absolute inset-x-3.5 bottom-[92px] z-10 mx-auto max-w-[452px] rounded-[32px] bg-white px-4 pt-[18px] pb-4 shadow-[0_12px_34px_rgba(16,20,24,.13)] sm:right-auto sm:left-3.5 sm:mx-0 sm:w-[400px]">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="display truncate text-[25px]">{pin.name}</h2>
          <p className="mt-[3px] text-sm leading-[1.45] text-muted">{pin.areaName}{distance === null ? `. Point ${pin.code}` : `, ${distance.toFixed(1)} km away`}</p>
        </div>
        <a href={directions(pin)} target="_blank" rel="noreferrer" aria-label="Directions" className={roundNight}><Icon name="directions" size={20} /></a>
      </div>
      <div className="mx-1 mt-[13px] mb-3.5 flex">
        {photos.map((src, i) => (
          <span key={src} className={`relative -mx-[5px] h-[78px] flex-1 overflow-hidden rounded-[20px] border-3 border-white shadow-[0_5px_14px_rgba(16,20,24,.14)] ${["-rotate-4", "rotate-2", "-rotate-2"][i]}`}>
            <Image src={src} alt={i === 0 && own ? "Photo sent with the report" : ""} fill unoptimized={i === 0 && !!own} sizes="140px" className="object-cover" />
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <div className="min-w-0 flex-1 rounded-[22px] bg-field px-3.5 pt-3.5 pb-[13px]">
          <Glass water={LEVEL[pin.status]} />
          <p className="mt-[7px] truncate text-sm leading-[1.2] font-medium tracking-[-0.01em]">{unsafe ? "Do not drink" : (open?.title ?? "Running")}</p>
        </div>
        <div className="min-w-0 flex-1 rounded-[22px] bg-field px-3.5 pt-3.5 pb-[13px]">
          {open ? (
            <>
              <TimeTicks createdAt={open.createdAt} dueAt={open.dueAt} now={now} count={24} height={26} />
              <p className="mt-[9px] truncate text-sm leading-[1.2] font-medium tracking-[-0.01em]">{left > 0 ? `${formatHours(left)} left` : `${formatSpan(-left)} late`}</p>
            </>
          ) : (
            <>
              <span className="flex size-7 items-center justify-center rounded-full bg-night text-white"><Icon name="check" size={17} stroke={2.2} /></span>
              <p className="mt-[7px] text-sm leading-[1.2] font-medium tracking-[-0.01em]">No open report</p>
            </>
          )}
        </div>
      </div>
      <Link href={assetPath(base, pin.code)} className={`${primaryButton} mt-2.5 h-[54px]! text-base!`}>{unsafe ? "See the warning" : open ? "See the report" : "Report a problem"}</Link>
      <span className="absolute -top-3 left-4 flex gap-1.5"><Tag tone={TEXT[pin.status][1]}>{TEXT[pin.status][0]}</Tag></span>
    </section>
  );
}
