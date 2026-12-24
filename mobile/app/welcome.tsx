import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Button, PosterScreen } from "@/components/ui";
import { useT } from "@/lib/i18n";

const PAGES = [
  { image: require("../assets/clay-tap.webp"), alt: "A clay tap with a red handle and a blue drop", title: "Broken tap?\nTell us once.", text: "Report it in a minute and follow the repair until water runs again." },
  { image: require("../assets/clay-scan.webp"), alt: "A clay phone scanning a QR code", title: "Scan the plate.\nSend one photo.", text: "The plate knows where you are, so there is no form to fill." },
  { image: require("../assets/clay-matka.webp"), alt: "A clay water pot, full, with a tick", title: "Water is back,\nand you know it.", text: "See a photo of the repair on your report." },
];

export default function Welcome() {
  const t = useT();
  const [at, setAt] = useState(0);
  const page = PAGES[at];
  const last = at === PAGES.length - 1;
  return (
    <PosterScreen image={page.image} alt={page.alt} step={at + 1} title={t(page.title)} text={t(page.text)}>
      {last ? (
        <>
          <Button onPress={() => router.push("/allow")}>{t("Get started")}</Button>
          <Button kind="soft" onPress={() => router.push("/sign-in")}>{t("I already have an account")}</Button>
        </>
      ) : (
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button kind="soft" style={{ flex: 1 }} onPress={() => setAt(PAGES.length - 1)}>{t("Skip")}</Button>
          <Button style={{ flex: 1.9 }} onPress={() => setAt(at + 1)}>{t("Next")}</Button>
        </View>
      )}
    </PosterScreen>
  );
}
