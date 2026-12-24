import type { Metadata } from "next";
import { Forgot } from "@/components/staff/AuthPages";

export const metadata: Metadata = { title: "Forgot password | Paani Alert" };
export default function Page() {
  return <Forgot />;
}
