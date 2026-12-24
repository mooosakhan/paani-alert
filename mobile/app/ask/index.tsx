import { askTitle } from "@paani/shared";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TabBar, useFoot } from "@/components/TabBar";
import { Retry, RowBones } from "@/components/Loader";
import { Rise } from "@/components/motion";
import { BLUE, C, Dot, Round, Title, Txt } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { usePlace } from "@/lib/place";

// Jahan pani ka intezam nahi: kaun kya de sakta hai. Har organization ki apni cheez (plant, facility, tanker).
export default function Ask() {
  const t = useT();
  const { top } = useSafeAreaInsets();
  const foot = useFoot();
  const { orgs, error, reload } = usePlace();
  const [waited] = useState(!orgs);
  const open = orgs?.filter((o) => o.features.includes("requests") && o.acceptsReports && o.areas.length > 0);
  return (
    <View style={{ flex: 1, paddingTop: top, backgroundColor: C.page }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 26, paddingBottom: foot + 84, gap: 8 }}>
        <View style={{ paddingHorizontal: 8, paddingBottom: 12, gap: 8 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
            <Title size={42} style={{ flexShrink: 1 }}>{t("Need water\nin your area?")}</Title>
            <Round icon="person" label={t("Profile")} onPress={() => router.push("/profile")} />
          </View>
          <Txt size={16} color={C.muted}>{t("Choose who to ask. It is free, with no account, and you can follow the answer.")}</Txt>
        </View>
        {open?.map((o, i) => (
          <Rise key={o.slug} when={waited} delay={i * 50}>
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/ask/[slug]", params: { slug: o.slug } })}
            style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 14, padding: 12, borderRadius: 28, backgroundColor: C.white }, pressed && { opacity: 0.85 }]}>
            <Dot icon={o.kinds.includes("water_point") ? "drop" : "truck"} size={62} icon2={28} back={BLUE} />
            <View style={{ flex: 1 }}>
              <Txt size={19} weight={500}>{t(askTitle(o))}</Txt>
              <Txt size={15} color={C.muted}>{o.name}</Txt>
            </View>
            <Dot icon="next" back={C.field} color={C.ink} />
          </Pressable>
          </Rise>
        ))}
        {open?.length === 0 && <Txt color={C.muted} style={{ padding: 8 }}>{t("Nobody is taking requests right now.")}</Txt>}
        {!orgs && !error && <RowBones />}
        {!orgs && error && <Retry error={error} reload={reload} />}
        <Image source={require("../../assets/clay-matka.webp")} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" contentFit="contain" style={{ alignSelf: "center", width: 220, height: 220, marginTop: 10 }} />
      </ScrollView>
      <TabBar on="ask" />
    </View>
  );
}
