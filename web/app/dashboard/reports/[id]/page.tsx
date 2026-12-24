import { Suspense } from "react";
import { ReportPage } from "@/components/staff/ReportPage";
import { Loading } from "@/components/staff/kit";

export const instant = false; // login ke baad browser mein banta hai

export default function Page({ params }: PageProps<"/dashboard/reports/[id]">) {
  return <Suspense fallback={<Loading />}>{params.then(({ id }) => <ReportPage key={id} id={id} />)}</Suspense>;
}
