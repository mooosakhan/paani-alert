import { Suspense } from "react";
import { OrgSetup } from "@/components/staff/Platform";
import { SplitBones } from "@/components/staff/bones";

export const instant = false; // login ke baad browser mein banta hai

export default function Page({ params }: PageProps<"/platform/orgs/[id]">) {
  return <Suspense fallback={<div className="flex p-5 max-md:p-3"><SplitBones form /></div>}>{params.then(({ id }) => <OrgSetup key={id} id={id} />)}</Suspense>;
}
