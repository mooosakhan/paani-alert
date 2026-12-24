import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { basePath } from "@/components/links";
import { Tracker } from "@/components/Tracker";
import { Brand, LoadingScreen, MessageScreen } from "@/components/ui";
import { getOrg, getTrack } from "@/lib/api";

// Tracking link jis ke paas ho wohi dekhe: search engines isay index na karein.
type Props = PageProps<"/o/[org]/t/[token]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const org = await getOrg((await params).org).catch(() => null);
  return { title: `Your report | ${org?.name ?? "Paani Alert"}`, robots: { index: false } };
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <TrackScreen params={params} />
    </Suspense>
  );
}

async function TrackScreen({ params }: { params: Props["params"] }) {
  await connection(); // sirf asli request par chale, prerender ke dauran nahi
  const { org: slug, token } = await params;
  const found = await Promise.all([getOrg(slug), getTrack(token)]).catch((error) => {
    console.error("track failed", error);
    return null;
  });
  if (!found) {
    return (
      <MessageScreen title="This page did not load">
        Something went wrong on our side. Your report is safe. Please open the link again in a minute.
      </MessageScreen>
    );
  }
  const [org, track] = found;
  // Saylani ke address par doosri organization ki report na khule
  if (!org || track?.org.slug !== org.slug) {
    return <MessageScreen title="We could not find this report">Check that you opened the whole link.</MessageScreen>;
  }
  return (
    <Brand color={track.org.brandColor}>
      <Tracker key={token} token={token} base={basePath(slug)} initial={track} />
    </Brand>
  );
}
