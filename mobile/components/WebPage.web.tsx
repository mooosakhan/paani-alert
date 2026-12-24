import { router } from "expo-router";
import { createElement, useEffect, useState } from "react";
import { View } from "react-native";
import { WEB_URL } from "@/lib/config";
import { DropLoader } from "./Loader";

// Sirf development mein browser se check karne ke liye
export function WebPage({ path }: { path: string; onPath: (url: string) => boolean; onBack?: () => void }) {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const hear = (e: MessageEvent) => e.origin === WEB_URL && e.data === "profile" && router.push("/profile");
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, []);
  return (
    <View style={{ flex: 1 }}>
      {createElement("iframe", { src: WEB_URL + path, onLoad: () => setLoaded(true), style: { border: 0, flex: 1, width: "100%" } })}
      {!loaded && <DropLoader />}
    </View>
  );
}
