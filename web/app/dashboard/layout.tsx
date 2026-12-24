import type { Metadata } from "next";
import { StaffShell } from "@/components/staff/Shell";

export const metadata: Metadata = { title: "Dashboard | Paani Alert", robots: { index: false } };
export default function Layout({ children }: LayoutProps<"/dashboard">) {
  return <StaffShell area="manage">{children}</StaffShell>;
}
