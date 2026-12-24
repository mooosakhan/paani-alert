"use client";

import * as maplibregl from "maplibre-gl";
import type { LayerSpecification, StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Supercluster from "supercluster";
import type { Pin, PinStatus } from "@paani/shared";
import { PIN_PHOTO } from "./PinMap";
import { DropLoader } from "./Loader";
import { Icon, roundLight } from "./ui";

maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

const STYLE_URL = "https://tiles.openfreemap.org/styles/positron"; // muft, key nahi chahiye
export const PIN_COLOR: Record<PinStatus, string> = { broken: "#D91C33", repair: "#B87900", running: "#0B7468" };
const PIN_TEXT: Record<PinStatus, string> = { broken: "needs help", repair: "in repair", running: "running" };

// Halke rang, taake pins numaya hon. tint: organization ka halka rang (dashboard).
async function loadStyle(signal: AbortSignal) {
  const style = (await (await fetch(STYLE_URL, { signal })).json()) as StyleSpecification;
  const paint = (l: LayerSpecification, key: string, value: string) => ((l as { paint?: Record<string, unknown> }).paint = { ...(l as { paint?: object }).paint, [key]: value });
  for (const l of style.layers) {
    if (l.type === "background") paint(l, "background-color", "#F3F5F6");
    else if (l.id === "water") paint(l, "fill-color", "#B4C6F9");
    else if (l.id === "park" || l.id === "landcover_wood") paint(l, "fill-color", "#DCEBE4");
    else if (l.id === "landuse_residential") paint(l, "fill-color", "#ECEFF2");
    else if (l.type === "line" && l.id.startsWith("highway")) paint(l, "line-color", "#FFFFFF");
  }
  const flat = style.layers.findIndex((l) => l.id === "building");
  const tall: LayerSpecification = {
    id: "building-3d", type: "fill-extrusion", source: "openmaptiles", "source-layer": "building", minzoom: 13,
    paint: { "fill-extrusion-color": "#FFFFFF", "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6], "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0], "fill-extrusion-opacity": 0.95 },
  };
  if (flat >= 0) style.layers.splice(style.layers.findIndex((l) => l.type === "symbol"), 0, tall);
  return style;
}

const VIEW = { "3d": { pitch: 50, bearing: -15 }, top: { pitch: 0, bearing: 0 } };

const el = (tag: string, className: string) => Object.assign(document.createElement(tag), { className });

// photos: chhota gol photo wala pin (phone ka map). Warna boond wala (dashboard).
// Bahar wala button MapLibre hilata hai, is liye harkat (animation) andar wale span par hoti hai.
function pinElement(pin: Pin, photos: boolean, now: number, onPick: () => void) {
  const button = el("button", "group cursor-pointer") as HTMLButtonElement;
  button.type = "button";
  button.setAttribute("aria-label", `${pin.name}, ${PIN_TEXT[pin.status]}`);
  const body = el("span", "flex min-w-11 flex-col items-center pt-2");
  if (photos) {
    const face = el("span", "relative isolate block size-[34px] origin-bottom rounded-full bg-white p-[2px] shadow-[0_3px_8px_rgba(16,20,24,.24)] transition-transform group-aria-pressed:scale-140 after:absolute after:-bottom-[4px] after:left-1/2 after:-z-1 after:size-2.5 after:-translate-x-1/2 after:rotate-45 after:rounded-[2px] after:bg-white");
    const img = el("img", "size-full rounded-full object-cover") as HTMLImageElement;
    img.src = pin.open?.photoUrl ?? PIN_PHOTO[pin.status];
    img.alt = "";
    face.append(img);
    body.append(face);
    // Chalte hue point par koi lafz nahi: neeche ka card bata deta hai
    if (pin.status !== "running") {
      const late = pin.open && Date.parse(pin.open.dueAt) < now;
      const tag = el("span", `relative -mt-2 flex h-[18px] items-center rounded-full border-[1.5px] border-white px-1.5 font-sans text-[10px] font-semibold whitespace-nowrap shadow-[0_2px_5px_rgba(16,20,24,.16)] ${pin.status === "repair" ? "bg-repair-bg text-repair-text" : "bg-broken text-white"}`);
      tag.textContent = late ? "Late" : (pin.open?.title ?? "Needs help");
      body.append(tag);
    }
  } else {
    body.innerHTML = `<svg width="28" height="35" viewBox="0 0 32 40" aria-hidden="true" class="origin-bottom transition-transform group-aria-pressed:scale-135" style="filter:drop-shadow(0 4px 5px rgba(16,20,24,.22))"><path d="M16 39C10 30 2.500 23.500 2.500 15a13.500 13.500 0 0 1 27 0c0 8.500-7.500 15-13.500 24z" fill="${PIN_COLOR[pin.status]}" stroke="#fff" stroke-width="2.500"/><circle cx="16" cy="15" r="5" fill="#fff"/></svg>`;
    const label = el("span", "mt-[3px] max-w-40 truncate rounded-full bg-white/94 px-2.5 py-1 font-sans text-xs leading-[1.3] font-medium text-ink shadow-[0_3px_10px_rgba(16,20,24,.12)] group-aria-pressed:text-white");
    label.textContent = pin.name; // textContent: naam manager likhta hai, HTML na bane
    body.append(label);
  }
  button.append(body);
  button.onclick = (e) => (e.stopPropagation(), onPick());
  return button;
}

type Tally = { broken: number; repair: number };
const CLUSTER_MAX = 16; // is ke baad har point alag

// Kai points aik gol mein. Kone ka nishan: andar kitne kharab ya zer e marammat hain.
function groupElement(count: number, { broken, repair }: Tally, onOpen: () => void) {
  const button = el("button", "cursor-pointer") as HTMLButtonElement;
  button.type = "button";
  button.setAttribute("aria-label", `${count} points${broken ? `, ${broken} ${broken === 1 ? "needs" : "need"} help` : ""}${repair ? `, ${repair} in repair` : ""}. Zoom in`);
  const body = el("span", "flex size-14 items-center justify-center");
  const size = count < 10 ? "size-9 text-[13px]" : count < 40 ? "size-[42px] text-sm" : "size-12 text-[15px]";
  const face = el("span", `relative flex items-center justify-center rounded-full border-2 border-white bg-primary font-sans font-semibold text-white shadow-[0_4px_12px_rgba(16,20,24,.24)] ${size}`);
  face.textContent = String(count);
  if (broken || repair) {
    const badge = el("span", `absolute -top-1.5 -right-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-[1.5px] border-white px-1 text-[10px] leading-none ${broken ? "bg-broken text-white" : "bg-repair-bg text-repair-text"}`);
    badge.textContent = String(broken || repair);
    face.append(badge);
  }
  body.append(face);
  button.append(body);
  button.onclick = (e) => (e.stopPropagation(), onOpen());
  return button;
}

type Props = {
  pins: Pin[]; selected: string | null; onSelect: (id: string) => void;
  photos?: boolean; me?: { lat: number; lng: number } | null; bottom?: number; // bottom: card ke peeche chhupi jagah
};
export default function PinMapView({ pins, selected, onSelect, photos = false, me = null, bottom = 60 }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef(new Map<string, maplibregl.Marker>());
  const draw = useRef<(moving: boolean) => void>(() => {});
  const shownPick = useRef(selected);
  const pick = useRef(onSelect);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<"3d" | "top">("3d");
  const [ready, setReady] = useState(false);
  const [drawn, setDrawn] = useState(false); // sarkein bhi aa gayin

  useEffect(() => void (pick.current = onSelect), [onSelect]);

  const fit = (animate: boolean) => {
    if (!map.current || pins.length === 0) return;
    const bounds = new maplibregl.LngLatBounds();
    // Shuru mein sirf aik shehar: poora mulk aik sath ho to pins aik doosre par chadh jate hain. "Show every point" sab dikhata hai.
    const home = pins.find((p) => p.id === selected) ?? pins[0];
    const city = animate ? pins : pins.filter((p) => Math.abs(p.lat - home.lat) < 0.35 && Math.abs(p.lng - home.lng) < 0.35);
    city.forEach((p) => bounds.extend([p.lng, p.lat]));
    const wide = (box.current?.clientWidth ?? 0) > 700;
    const near = !wide && photos && !animate && pins.find((p) => p.id === selected);
    // Phone par sab points aik sath bohat chhote ho jate hain: chune hue ke aas paas se shuru
    if (near) return void map.current.jumpTo({ center: [near.lng, near.lat], zoom: 11.6, padding: { top: 120, bottom, left: 0, right: 0 }, ...VIEW[view] });
    map.current.fitBounds(bounds, { padding: wide ? { top: 130, bottom: 110, left: photos ? 460 : 90, right: 110 } : { top: 170, bottom, left: 50, right: 50 }, maxZoom: 15, animate, ...VIEW[view] });
  };

  useEffect(() => {
    const stop = new AbortController();
    const mine = markers.current;
    // Naqsha aaya hi nahi: hamesha loader ghoomta rehne se behtar saaf paigham
    const late = setTimeout(() => {
      if (map.current) return;
      stop.abort();
      setFailed(true);
    }, 20_000);
    loadStyle(stop.signal)
      .then((style) => {
        if (stop.signal.aborted || !box.current) return;
        map.current = new maplibregl.Map({ container: box.current, style, center: [67.06, 24.89], zoom: 10.5, ...VIEW["3d"], attributionControl: { compact: true } });
        map.current.once("load", () => setDrawn(true));
        setTimeout(() => setDrawn(true), 6000); // sarkein der karein to bhi pins ka map kaam aata hai
        let level = Math.floor(map.current.getZoom());
        map.current.on("zoom", () => {
          const next = Math.floor(map.current?.getZoom() ?? level);
          if (next === level) return;
          level = next;
          draw.current(true);
        });
        setReady(true);
        // Naqshe walon ka naam pehle poora, phir chhota: "i" dabane par wapas
        setTimeout(() => box.current?.querySelector(".maplibregl-compact-show")?.classList.remove("maplibregl-compact-show"), 6000);
      })
      .catch((error) => {
        if (stop.signal.aborted) return;
        console.error("map failed", error);
        setFailed(true); // internet nahi, ya phone WebGL nahi chalata
      });
    return () => {
      clearTimeout(late);
      stop.abort();
      map.current?.remove();
      map.current = null;
      mine.clear();
    };
  }, []);

  useEffect(() => {
    if (!ready || !map.current) return;
    const first = markers.current.size === 0;

    // Chuna hua point kabhi group mein nahi chhupta
    const alone = pins.find((p) => p.id === selected);
    const groups = new Supercluster<{ pin: Pin }, Tally>({
      radius: 58, maxZoom: CLUSTER_MAX,
      map: ({ pin }) => ({ broken: Number(pin.status === "broken"), repair: Number(pin.status === "repair") }),
      reduce: (sum, one) => { sum.broken += one.broken; sum.repair += one.repair; },
    }).load(pins.filter((p) => p !== alone).map((pin) => ({ type: "Feature", properties: { pin }, geometry: { type: "Point", coordinates: [pin.lng, pin.lat] } })));

    // Aik hi jagah wale points (jaise aik hospital ke do plants) poore zoom par gol daire mein khulte hain
    const same = new Map<string, string[]>();
    for (const p of pins) same.set(`${p.lat},${p.lng}`, [...(same.get(`${p.lat},${p.lng}`) ?? []), p.id]);
    const nudge = (p: Pin): [number, number] => {
      const ids = same.get(`${p.lat},${p.lng}`)!;
      if (ids.length === 1) return [0, 0];
      const turn = (ids.indexOf(p.id) / ids.length) * 2 * Math.PI;
      const r = Math.max(24, ids.length * 7);
      return [Math.cos(turn) * r, Math.sin(turn) * r];
    };

    draw.current = (moving) => {
      const m = map.current;
      if (!m) return;
      type Item = { at: [number, number]; make: () => HTMLElement; pin?: Pin };
      const next = new Map<string, Item>();
      const addPin = (pin: Pin) =>
        next.set([pin.id, pin.name, pin.status, pin.lat, pin.lng, pin.open?.dueAt].join("|"), { at: [pin.lng, pin.lat], pin, make: () => pinElement(pin, photos, Date.now(), () => pick.current(pin.id)) });
      for (const f of groups.getClusters([-180, -85, 180, 85], Math.floor(m.getZoom()))) {
        const at = f.geometry.coordinates as [number, number];
        if (!("cluster" in f.properties)) {
          addPin(f.properties.pin);
          continue;
        }
        const { cluster_id: id, point_count: count, broken, repair } = f.properties as { cluster_id: number; point_count: number } & Tally;
        next.set(["group", ...at, count, broken, repair].join("|"), {
          at,
          make: () => groupElement(count, { broken, repair }, () => {
            const wide = (box.current?.clientWidth ?? 0) > 700;
            m.easeTo({ center: at, zoom: groups.getClusterExpansionZoom(id) + 0.2, offset: [wide && photos ? 175 : 0, 0], duration: 600 });
          }),
        });
      }
      if (alone) addPin(alone);

      const gone: { x: number; y: number }[] = [];
      for (const [key, marker] of markers.current) {
        if (next.has(key)) continue;
        gone.push(m.project(marker.getLngLat()));
        marker.remove();
        markers.current.delete(key);
      }
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      for (const [key, { at, make, pin }] of next) {
        if (!markers.current.has(key)) {
          const node = make();
          const [x, y] = pin ? nudge(pin) : [0, 0];
          markers.current.set(key, new maplibregl.Marker({ element: node, anchor: pin ? "bottom" : "center", offset: [x, y + (pin ? (photos ? 4 : 25) : 0)] }).setLngLat(at).addTo(m));
          // Naya pin us jagah se nikalta hai jahan us ka group tha
          if (moving && !still && gone.length) {
            const to = m.project(at);
            const from = gone.reduce((a, b) => (Math.hypot(b.x - to.x, b.y - to.y) < Math.hypot(a.x - to.x, a.y - to.y) ? b : a));
            const far = Math.min(1, 90 / Math.max(1, Math.hypot(from.x - to.x, from.y - to.y)));
            node.firstElementChild!.animate(
              [{ transform: `translate(${(from.x - to.x) * far}px, ${(from.y - to.y) * far}px) scale(.6)`, opacity: 0 }, { transform: "none", opacity: 1 }],
              { duration: 280, easing: "cubic-bezier(.2,.8,.2,1)" },
            );
          }
        }
        const node = markers.current.get(key)!.getElement();
        if (!pin) {
          node.style.zIndex = "3";
          continue;
        }
        const on = pin.id === selected;
        node.setAttribute("aria-pressed", String(on));
        node.style.zIndex = on ? "5" : pin.status === "running" ? "1" : "2";
        if (photos) continue;
        const label = node.firstElementChild!.lastElementChild as HTMLElement;
        label.style.background = on ? PIN_COLOR[pin.status] : "";
        label.style.visibility = on || pin.status !== "running" ? "" : "hidden"; // chalte hue point ka naam dabane par
      }
    };

    if (first) fit(false);
    else if (alone && shownPick.current !== selected && box.current) {
      // Search se doosre shehar ka point chuna: map wahan le jao
      const { x, y } = map.current.project([alone.lng, alone.lat]);
      const { clientWidth: w, clientHeight: h } = box.current;
      if (x < 0 || y < 0 || x > w || y > h) map.current.easeTo({ center: [alone.lng, alone.lat], zoom: 13, offset: [w > 700 && photos ? 175 : 0, 0], duration: 800 });
    }
    shownPick.current = selected;
    draw.current(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fit sirf pehli dafa; baad mein banda jahan dekh raha ho wahin rahe
  }, [pins, selected, ready]);

  useEffect(() => void (ready && map.current?.easeTo({ ...VIEW[view], duration: 500 })), [view, ready]);

  useEffect(() => {
    if (!ready || !map.current || !me) return;
    const dot = el("span", "flex size-[52px] items-center justify-center rounded-full bg-primary/16");
    dot.innerHTML = '<span class="size-4 rounded-full border-3 border-white bg-primary shadow-float"></span>';
    const marker = new maplibregl.Marker({ element: dot }).setLngLat([me.lng, me.lat]).addTo(map.current);
    map.current.easeTo({ center: [me.lng, me.lat], zoom: 13, padding: { bottom, top: 0, left: 0, right: 0 } });
    return () => void marker.remove();
  }, [me, ready, bottom]);

  if (failed) return <p className="flex h-full items-center justify-center px-8 text-center text-muted">The map could not load. Check the internet and reload the page.</p>;
  return (
    <div className="relative size-full">
      <div ref={box} style={{ "--map-foot": `${photos ? bottom + 46 : 0}px` } as CSSProperties} className="size-full max-sm:[&_.maplibregl-ctrl-bottom-right]:bottom-(--map-foot)!" />
      {!drawn && <div style={{ "--map-foot": `${photos ? bottom : 0}px` } as CSSProperties} className="pointer-events-none absolute inset-0 flex items-center justify-center bg-tint px-8 max-md:pb-(--map-foot)"><DropLoader text="Loading the map..." /></div>}
      <div className={`absolute right-4 z-5 flex flex-col items-end gap-2 max-md:hidden ${photos ? "bottom-24" : "bottom-10"}`}>
        <button type="button" aria-label="Zoom in" className={roundLight} onClick={() => map.current?.zoomIn()}><Icon name="plus" size={20} /></button>
        <button type="button" aria-label="Zoom out" className={roundLight} onClick={() => map.current?.zoomOut()}><Icon name="minus" size={20} /></button>
        <button type="button" aria-label="Show every point" className={`${roundLight} mb-1`} onClick={() => fit(true)}><Icon name="locate" size={20} /></button>
        <div role="group" aria-label="Map style" className="flex rounded-full bg-white p-[5px]">
          {([["3d", "3D"], ["top", "From above"]] as const).map(([key, text]) => (
            <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key)} className={`h-11 cursor-pointer rounded-full px-[18px] text-[15px] font-medium ${view === key ? "bg-night text-white" : ""}`}>{text}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
