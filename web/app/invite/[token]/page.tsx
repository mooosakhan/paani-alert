import type { Metadata } from "next";
import { Suspense } from "react";
import { AcceptInvite } from "@/components/staff/AuthPages";
import { FullPage } from "@/components/staff/bones";

// Link khud raaz hai: doosri site ko referrer mein na jaye
export const metadata: Metadata = { title: "Join the team | Paani Alert", referrer: "no-referrer", robots: { index: false } };

export default function Page({ params }: PageProps<"/invite/[token]">) {
  return <Suspense fallback={<FullPage />}>{params.then(({ token }) => <AcceptInvite token={token} />)}</Suspense>;
}
