import type { Metadata } from "next";
import { StaffShell } from "@/components/staff/Shell";

export const metadata: Metadata = { title: "Jobs | Paani Alert", robots: { index: false } };
export default function Layout({ children }: LayoutProps<"/tech">) {
  return <StaffShell area="tech">{children}</StaffShell>;
}
