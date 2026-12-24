import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ReportFlow } from "@/components/ReportFlow";
import { LoadingScreen, MessageScreen } from "@/components/ui";
import { getPoint, type Point } from "@/lib/points";

export const metadata: Metadata = { title: "Report a tap | Paani Alert" };

export default function Page({ params }: PageProps<"/p/[code]">) {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <PointPage params={params} />
    </Suspense>
  );
}

async function PointPage({ params }: { params: Promise<{ code: string }> }) {
  await connection(); // sirf asli request par chale, prerender ke dauran nahi
  const { code } = await params;
  let point: Point | null;
  try {
    point = await getPoint(code);
  } catch (error) {
    console.error("point failed", error);
    return (
      <MessageScreen title="This page did not load">
        Something went wrong on our side. Please scan the plate again in a minute.
      </MessageScreen>
    );
  }
  if (!point) {
    return (
      <MessageScreen title="We do not know this plate">
        Check the code printed on the plate, or scan it again.
      </MessageScreen>
    );
  }
  return <ReportFlow point={point} />;
}
