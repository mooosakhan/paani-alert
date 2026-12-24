import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { basePath } from "@/components/links";
import { MyReports } from "@/components/MyReports";
import { Brand, LoadingScreen, MessageScreen } from "@/components/ui";
import { getOrg } from "@/lib/api";

type Props = PageProps<"/o/[org]/my-reports">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const org = await getOrg((await params).org).catch(() => null);
  return { title: `My reports | ${org?.name ?? "Paani Alert"}`, robots: { index: false } };
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <MyReportsScreen params={params} />
    </Suspense>
  );
}

async function MyReportsScreen({ params }: { params: Props["params"] }) {
  await connection();
  const { org: slug } = await params;
  const org = await getOrg(slug).catch((error) => {
    console.error("org failed", error);
    return "failed" as const;
  });
  if (org === "failed") {
    return <MessageScreen title="This page did not load">Something went wrong on our side. Please try again in a minute.</MessageScreen>;
  }
  if (!org) return <MessageScreen title="We could not find this page">Check that you opened the whole link.</MessageScreen>;
  return (
    <Brand color={org.brandColor}>
      <MyReports org={org} base={basePath(slug)} />
    </Brand>
  );
}
