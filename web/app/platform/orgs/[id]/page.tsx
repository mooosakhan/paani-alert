import { Suspense } from "react";
import { OrgSetup } from "@/components/staff/Platform";
import { Loading } from "@/components/staff/kit";

export const instant = false; // login ke baad browser mein banta hai

export default function Page({ params }: PageProps<"/platform/orgs/[id]">) {
  return <Suspense fallback={<Loading />}>{params.then(({ id }) => <OrgSetup key={id} id={id} />)}</Suspense>;
}
