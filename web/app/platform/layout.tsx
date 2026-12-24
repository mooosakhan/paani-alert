import type { Metadata } from "next";
import { StaffShell } from "@/components/staff/Shell";

export const metadata: Metadata = { title: "Platform | Paani Alert", robots: { index: false } };
export default function Layout({ children }: LayoutProps<"/platform">) {
  return <StaffShell area="platform">{children}</StaffShell>;
}
