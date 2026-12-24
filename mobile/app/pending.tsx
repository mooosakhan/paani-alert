import { Redirect, router, useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { Button, PosterScreen } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useAction } from "@/lib/use-action";

export default function Pending() {
  const t = useT();
  const { me, reload, signOut } = useSession();
  const { busy, run } = useAction();
  // Manager manzoor kare to screen khud aage barh jaye
  useFocusEffect(useCallback(() => {
    reload().catch(() => {});
    const timer = setInterval(() => reload().catch(() => {}), 10_000);
    return () => clearInterval(timer);
  }, [reload]));
  if (!me || me.role !== "technician" || me.status === "active") return <Redirect href="/" />;
  const waiting = me.status === "pending";
  return (
    <PosterScreen image={require("../assets/clay-clock.webp")} alt="A clay alarm clock" title={t(waiting ? "Your manager is checking your details" : "You do not have access")} text={t(waiting ? "This page opens by itself when they approve you." : "Ask your manager.")}>
      <Button onPress={() => router.push("/home")}>{t("Look around the map")}</Button>
      <Button kind="soft" busy={busy} onPress={() => run(signOut)}>{t(busy ? "Signing out..." : "Sign out")}</Button>
    </PosterScreen>
  );
}
