import { Suspense } from "react";
import { TechJob } from "@/components/staff/Tech";
import { JobBones } from "@/components/staff/bones";

export const instant = false; // login ke baad browser mein banta hai

export default function Page({ params }: PageProps<"/tech/jobs/[id]">) {
  return <Suspense fallback={<JobBones />}>{params.then(({ id }) => <TechJob key={id} id={id} />)}</Suspense>;
}
