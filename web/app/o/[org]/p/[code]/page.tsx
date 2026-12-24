import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { basePath } from "@/components/links";
import { ReportFlow } from "@/components/ReportFlow";
import { Brand, LoadingScreen, MessageScreen } from "@/components/ui";
import { getAssetPage, getOrg } from "@/lib/api";

type Props = PageProps<"/o/[org]/p/[code]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const org = await getOrg((await params).org).catch(() => null);
  return { title: `Report a problem | ${org?.name ?? "Paani Alert"}` };
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <AssetScreen params={params} />
    </Suspense>
  );
}

async function AssetScreen({ params }: { params: Props["params"] }) {
  await connection(); // sirf asli request par chale, prerender ke dauran nahi
  const { org: slug, code } = await params;
  const found = await Promise.all([getOrg(slug), getAssetPage(slug, code)]).catch((error) => {
    console.error("asset page failed", error);
    return null;
  });
  if (!found) {
    return (
      <MessageScreen title="This page did not load">
        Something went wrong on our side. Please scan the plate again in a minute.
      </MessageScreen>
    );
  }
  const [org, page] = found;
  if (!org || !page) {
    return (
      <MessageScreen title="We do not know this plate">Check the code printed on the plate, or scan it again.</MessageScreen>
    );
  }
  if (!org.acceptsReports) {
    return (
      <MessageScreen title="Reports are paused">
        {org.name} is not taking new reports right now. Links to old reports still work.
      </MessageScreen>
    );
  }
  return (
    <Brand color={org.brandColor}>
      <ReportFlow key={code} org={org} base={basePath(slug)} page={page} />
    </Brand>
  );
}
