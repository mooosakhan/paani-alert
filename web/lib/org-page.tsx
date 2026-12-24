import type { PublicOrg } from "@paani/shared";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { basePath } from "@/components/links";
import { LoadingScreen } from "@/components/Loader";
import { MessageScreen } from "@/components/ui";
import { getOrg } from "./api";

type Params = Promise<{ org: string }>;

export const orgTitle = (title: string) =>
  async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
    await connection();
    const org = await getOrg((await params).org).catch(() => null);
    return { title: title ? `${title} | ${org?.name ?? "Paani Alert"}` : (org?.name ?? "Paani Alert") };
  };

type Render<P> = (org: PublicOrg, base: string, key: string, params: P) => ReactNode | Promise<ReactNode>;

// Organization ka har public safha: dhoondo, na mile to saaf paigham.
// wait: intezar mein us safhe ki apni shakal.
export function OrgPage<P extends { org: string }>({ params, wait = <LoadingScreen />, children }: { params: Promise<P>; wait?: ReactNode; children: Render<P> }) {
  return (
    <Suspense fallback={wait}>
      <Load params={params}>{children}</Load>
    </Suspense>
  );
}

const problem = (
  <MessageScreen title="This page did not load">Something went wrong on our side. Please try again in a minute.</MessageScreen>
);

async function Load<P extends { org: string }>({ params, children }: { params: Promise<P>; children: Render<P> }) {
  await connection();
  const all = await params;
  let org: PublicOrg | null;
  let body: ReactNode = null;
  try {
    org = await getOrg(all.org);
    if (org) body = await children(org, basePath(all.org), all.org, all);
  } catch (error) {
    console.error("organization page failed", error);
    return problem;
  }
  if (!org) return <MessageScreen title="We could not find this page">Check that you opened the whole link, or scan the plate again.</MessageScreen>;
  return body;
}
