import { router, useFocusEffect } from "expo-router";
import { useCallback, type ReactNode } from "react";
import { useSession } from "@/lib/session";

// Technician ka login na ho ya khatam ho jaye to screen ka kuch nahi dikhta, aur app shuru wali jagah chali jati hai
export function StaffOnly({ children }: { children: ReactNode }) {
  const { me } = useSession();
  const working = me?.role === "technician" && me.status === "active";
  useFocusEffect(useCallback(() => void (!working && router.dismissTo("/")), [working]));
  return working ? children : null;
}
