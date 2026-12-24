import type { Metadata } from "next";
import { Login } from "@/components/staff/AuthPages";

export const metadata: Metadata = { title: "Staff sign in | Paani Alert" };
export default function Page() {
  return <Login base="" />;
}
