"use client";

import { formatHours, type PublicOrg, type PublicRequest, type Track } from "@paani/shared";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { fetchTrack, getPublic, onSavedChange, parseSaved, savedRaw } from "@/lib/client";
import { requestPath, trackPath } from "./links";
import { BottomBar } from "./BottomBar";
import { STEP_NAMES } from "./request-text";
import { Bone, RowBones, Waiting } from "./Loader";
import { Icon, Screen, Tag, TimeTicks } from "./ui";

// undefined: abhi aa rahi hai. null: nahi mili ya internet nahi.
type Loaded = Record<string, Track | null>;

export function MyReports({ org, base }: { org: PublicOrg; base: string }) {
  const raw = useSyncExternalStore(onSavedChange, () => savedRaw(org.slug), () => null);
  const tokens = useMemo(() => (raw === null ? null : parseSaved(raw)), [raw]);
  const askedRaw = useSyncExternalStore(onSavedChange, () => savedRaw(org.slug, "requests"), () => "[]");
  const asked = useMemo(() => parseSaved(askedRaw), [askedRaw]);
  const [loaded, setLoaded] = useState<Loaded>({});

  useEffect(() => {
    let live = true;
    for (const token of tokens ?? []) {
      fetchTrack(token)
        .catch(() => null)
        .then((track) => live && setLoaded((old) => ({ ...old, [token]: track })));
    }
    return () => {
      live = false;
    };
  }, [tokens]);

  const empty = tokens?.length === 0 && asked.length === 0;
  const truck = !org.kinds.includes("water_point");
  return (
    <Screen>
      <div className="px-5 pt-[26px] pb-5">
        <h1 className="display text-[42px]">My reports</h1>
        <p className="mt-2 text-base leading-[1.45] text-muted">Saved on this phone. No account needed.</p>
      </div>
      <div className="flex flex-col gap-2 px-3 pb-[104px]">
        {empty && (
          <p className="rounded-[28px] bg-white p-5 text-base leading-[1.45]">
            Nothing here yet. Scan the plate on a {truck ? "truck" : "broken tap"} to send your first report.
          </p>
        )}
        {tokens === null && <Waiting><RowBones /></Waiting>}
        <ul className="flex flex-col gap-2">
          {(tokens ?? []).map((token) => <Row key={token} href={trackPath(base, token)} track={loaded[token]} />)}
          {asked.map((token) => <Asked key={token} token={token} href={requestPath(base, token)} />)}
        </ul>
        {org.features.includes("requests") && org.acceptsReports && (
          <Link href={`${base}/ask`} className="relative flex h-[172px] flex-col justify-between overflow-hidden rounded-[30px] bg-primary p-5 text-on-primary">
            {!truck && <Image src="/images/clay-matka.webp" alt="" width={640} height={640} sizes="210px" className="absolute -right-[34px] -bottom-12 h-auto w-[210px]" />}
            <span className="relative text-2xl leading-[1.08] font-medium tracking-[-0.025em]">{truck ? <>No water<br />at home?</> : <>No water point<br />near you?</>}</span>
            <span className="relative flex h-12 items-center self-start rounded-full bg-white px-5 text-[15px] font-medium text-ink">{truck ? "Ask for a tanker" : `Ask for a new ${org.offer.name}`}</span>
          </Link>
        )}
      </div>
      <BottomBar org={org} base={base} active="reports" />
    </Screen>
  );
}

const row = "block rounded-[28px] bg-white p-3";
const thumb = "relative flex size-[66px] flex-none items-center justify-center overflow-hidden rounded-[20px] bg-tint";
// Report aane tak: do lakeerein, report ki likhai ki jagah
const Lines = () => <Waiting className="space-y-2.5 py-1"><Bone className="h-4 w-3/5" /><Bone className="h-3 w-2/5" /></Waiting>;

function Row({ href, track }: { href: string; track: Track | null | undefined }) {
  const photo = track && (track.resolvePhotoUrl ?? track.photoUrl);
  return (
    <li>
      <Link href={href} className={row}>
        <span className="flex items-center gap-3.5">
          <span className={thumb}>
            {photo ? <Image src={photo} alt="" fill unoptimized className="object-cover" /> : <Icon name={track?.asset.kind === "truck" ? "truck" : "camera"} size={30} />}
          </span>
          <span className="min-w-0 flex-1">
            {track === undefined ? <Lines /> : (
              <>
                <span className="block text-lg leading-tight font-medium tracking-[-0.02em]">{track ? track.problemTitle : "Could not load this report"}</span>
                <span className="block text-[15px] leading-[1.45] text-muted">{track ? track.asset.name : "Tap to try again"}</span>
              </>
            )}
          </span>
          {track && <Status track={track} />}
        </span>
        {track && track.status !== "resolved" && (
          <span className="block px-1.5 pt-3.5 pb-1.5"><TimeTicks grow createdAt={track.createdAt} dueAt={track.dueAt} now={track.now} count={48} /></span>
        )}
      </Link>
    </li>
  );
}

function Asked({ token, href }: { token: string; href: string }) {
  const [r, setR] = useState<PublicRequest | null>();
  useEffect(() => {
    let live = true;
    getPublic<PublicRequest>(`/requests/${token}`).then((v) => live && setR(v), () => live && setR(null));
    return () => void (live = false);
  }, [token]);
  return (
    <li>
      <Link href={href} className={`${row} flex items-center gap-3.5`}>
        <span className={thumb}><Icon name={r?.kind === "truck" ? "truck" : "requests"} size={30} /></span>
        <span className="min-w-0 flex-1">
          {r === undefined ? <Lines /> : <span className="block text-lg leading-tight font-medium tracking-[-0.02em]">{r ? (r.kind === "truck" ? "Water tanker" : `New ${r.offer.name}`) : "Could not load this request"}</span>}
          {r && <span className="block truncate text-[15px] leading-[1.45] text-muted">{r.areaName}, {r.landmark}</span>}
        </span>
        {r && <Tag tone={r.status === "running" ? "fixed" : r.status === "declined" ? "quiet" : "repair"}>{STEP_NAMES[r.kind][r.status]}</Tag>}
      </Link>
    </li>
  );
}

function Status({ track }: { track: Track }) {
  if (track.status === "resolved") {
    const took = Date.parse(track.resolvedAt ?? track.now) - Date.parse(track.createdAt);
    return <Tag tone="fixed">{`${track.closeWith === "answer" ? "Answered" : "Fixed"} in ${formatHours(took)}`}</Tag>;
  }
  const left = Date.parse(track.dueAt) - Date.parse(track.now);
  return left > 0 ? <Tag tone="quiet">{`${formatHours(left)} left`}</Tag> : <Tag tone="broken">{`${formatHours(-left)} late`}</Tag>;
}
