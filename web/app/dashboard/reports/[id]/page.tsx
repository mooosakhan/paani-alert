import { Suspense } from "react";
import { ReportPage } from "@/components/staff/ReportPage";
import { ReportBones } from "@/components/staff/bones";

export const instant = false; // login ke baad browser mein banta hai

export default function Page({ params }: PageProps<"/dashboard/reports/[id]">) {
  return <Suspense fallback={<ReportBones />}>{params.then(({ id }) => <ReportPage key={id} id={id} />)}</Suspense>;
}
