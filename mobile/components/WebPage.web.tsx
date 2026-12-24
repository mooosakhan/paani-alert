import { router } from "expo-router";
import { createElement, useEffect } from "react";
import { WEB_URL } from "@/lib/config";

// Sirf development mein browser se check karne ke liye
export function WebPage({ path }: { path: string; onPath: (url: string) => boolean; onBack?: () => void }) {
  useEffect(() => {
    const hear = (e: MessageEvent) => e.origin === WEB_URL && e.data === "profile" && router.push("/profile");
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, []);
  return createElement("iframe", { src: WEB_URL + path, style: { border: 0, flex: 1, width: "100%" } });
}
