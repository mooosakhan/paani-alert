import * as Location from "expo-location";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Linking, Pressable, View } from "react-native";
import { BLUE, Button, C, Cloud, Sheet, Sky, Title, Txt, tint } from "@/components/ui";
import { goBack } from "@/lib/go-back";
import { useT } from "@/lib/i18n";
import { useAction } from "@/lib/use-action";

// Notifications ki ijazat yahan nahi: woh sirf technician se, login ke baad (lib/push.ts)
export default function Allow() {
  const t = useT();
  const { busy, run } = useAction();
  const home = () => router.dismissTo("/home");
  // Pehle mana kar chuke hon to phone dobara nahi poochta, is liye settings khol dete hain
  const ask = () =>
    run(async () => {
      const answer = await Location.requestForegroundPermissionsAsync().catch(() => null);
      if (answer && !answer.granted && !answer.canAskAgain) void Linking.openSettings();
      home();
    });
  return (
    <Sky>
      <Cloud small width={236} left={214} top={96} />
      <Pressable accessibilityRole="button" accessibilityLabel={t("Back")} onPress={() => goBack("/welcome")} style={{ flex: 1, minHeight: 60 }} />
      <Sheet style={{ alignItems: "center" }}>
        <View style={{ alignSelf: "stretch", height: 262, borderRadius: 26, backgroundColor: tint(BLUE), alignItems: "center", justifyContent: "center" }}>
          <Image source={require("../assets/clay-pin.webp")} accessibilityLabel="A clay location pin with a water drop" contentFit="contain" style={{ width: 220, height: 246 }} />
        </View>
        <Title size={31} center style={{ marginTop: 24 }}>{t("Find water\npoints near you")}</Title>
        <Txt size={16} color={C.muted} center style={{ marginTop: 12, marginBottom: 24, maxWidth: 260 }}>{t("Allow your location to see the closest taps on the map.")}</Txt>
        <View style={{ alignSelf: "stretch", gap: 10 }}>
          <Button disabled={busy} onPress={ask}>{t("Allow location")}</Button>
          <Button kind="soft" onPress={home}>{t("Not now")}</Button>
        </View>
      </Sheet>
    </Sky>
  );
}
