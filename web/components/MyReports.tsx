"use client";

import { formatHours, type PublicOrg, type Track } from "@paani/shared";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { fetchTrack, onSavedChange, parseSaved, savedRaw } from "@/lib/client";
import { trackPath } from "./links";
import { Icon, SampleTag, Screen, Tag } from "./ui";

// undefined: abhi aa rahi hai. null: nahi mili ya internet nahi.
type Loaded = Record<string, Track | null>;

export function MyReports({ org, base }: { org: PublicOrg; base: string }) {
  const raw = useSyncExternalStore(onSavedChange, () => savedRaw(org.slug), () => null);
  const tokens = useMemo(() => (raw === null ? null : parseSaved(raw)), [raw]);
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

  return (
    <Screen>
      <div className="flex flex-1 flex-col px-[22px] pt-[30px] pb-[22px]">
        <div className="pb-3">
          <h1 className="text-[31px] leading-[1.12] font-semibold tracking-[-0.025em]">My reports</h1>
          <p className="mt-1.5 text-base leading-[1.45] text-muted">Saved on this phone. No account needed.</p>
        </div>
        {tokens?.length === 0 ? (
          <p className="border-t border-line pt-4 text-[17px] leading-normal">
            Nothing here yet. Scan the plate on a {org.kinds.includes("truck") ? "truck" : "broken tap"} to send your first report.
          </p>
        ) : (
          <ul className="border-t border-line">
            {(tokens ?? []).map((token) => (
              <Row key={token} href={trackPath(base, token)} track={loaded[token]} />
            ))}
          </ul>
        )}
      </div>
    </Screen>
  );
}

function Row({ href, track }: { href: string; track: Track | null | undefined }) {
  const photo = track && (track.resolvePhotoUrl ?? track.photoUrl);
  return (
    <li>
      <Link href={href} className="flex items-center gap-3.5 border-b border-line py-3.5">
        <span className="relative flex size-[68px] flex-none items-center justify-center overflow-hidden rounded-button bg-mist text-primary">
          {photo ? (
            <Image src={photo} alt="" fill unoptimized className="object-cover" />
          ) : (
            <Icon name={track?.asset.kind === "truck" ? "truck" : "camera"} size={28} stroke={1.8} />
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col items-start gap-[3px]">
          <span className="text-[17px] leading-[1.3] font-semibold">
            {track ? track.problemTitle : track === null ? "Could not load this report" : "Loading..."}
          </span>
          {track && (
            <>
              <span className="text-[15px] leading-[1.4] text-muted">{track.asset.name}</span>
              <span className="mt-1 flex flex-wrap gap-1.5">
                <Status track={track} />
                {track.asset.isSample && <SampleTag />}
              </span>
            </>
          )}
          {track === null && <span className="text-[15px] leading-[1.4] text-muted">Tap to try again</span>}
        </span>
        <span className="text-muted">
          <Icon name="next" size={20} />
        </span>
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
