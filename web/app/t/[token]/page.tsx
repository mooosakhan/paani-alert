import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Tracker } from "@/components/Tracker";
import { LoadingScreen, MessageScreen } from "@/components/ui";
import { getTrack, type Track } from "@/lib/track";

// Tracking link jis ke paas ho wohi dekhe: search engines isay index na karein.
export const metadata: Metadata = { title: "Your report | Paani Alert", robots: { index: false } };

export default function Page({ params }: PageProps<"/t/[token]">) {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <TrackPage params={params} />
    </Suspense>
  );
}

async function TrackPage({ params }: { params: Promise<{ token: string }> }) {
  await connection(); // sirf asli request par chale, prerender ke dauran nahi
  const { token } = await params;
  let track: Track | null;
  try {
    track = await getTrack(token);
  } catch (error) {
    console.error("track failed", error);
    return (
      <MessageScreen title="This page did not load">
        Something went wrong on our side. Your report is safe. Please open the link again in a minute.
      </MessageScreen>
    );
  }
  if (!track) {
    return (
      <MessageScreen title="We could not find this report">
        Check that you opened the whole link.
      </MessageScreen>
    );
  }
  return <Tracker key={token} token={token} initial={track} />;
}
