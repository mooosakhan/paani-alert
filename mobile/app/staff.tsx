import { Redirect, router } from "expo-router";
import { Linking } from "react-native";
import { Button, PosterScreen } from "@/components/ui";
import { WEB_URL } from "@/lib/config";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useAction } from "@/lib/use-action";

// Manager, owner aur super admin ka kaam laptop par hai
export default function Staff() {
  const t = useT();
  const { me, signOut } = useSession();
  const { busy, run } = useAction();
  if (!me || me.role === "technician") return <Redirect href="/" />;
  return (
    <PosterScreen image={require("../assets/clay-scan.webp")} alt="" title={t("Managers use the website")} text={t("The dashboard needs a bigger screen. Open it on a laptop.")}>
      <Button onPress={() => void Linking.openURL(`${WEB_URL}/login`)}>{t("Open the website")}</Button>
      <Button kind="soft" onPress={() => router.push("/profile")}>{t("Profile")}</Button>
      <Button kind="soft" busy={busy} onPress={() => run(signOut)}>{t(busy ? "Signing out..." : "Sign out")}</Button>
    </PosterScreen>
  );
}
