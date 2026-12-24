import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { C, Cloud, Dot, Logo, Sheet, Sky, Title, Txt } from "@/components/ui";
import { LANGS, useLang } from "@/lib/i18n";

export default function Language() {
  const { setLang } = useLang();
  return (
    <Sky>
      <Cloud small width={236} left={246} top={320} />
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 50 }}><Logo size={34} /></View>
      <Sheet style={{ paddingTop: 28 }}>
        <Title size={28} center style={{ marginBottom: 22 }}>Choose your language</Title>
        <View style={{ gap: 10 }}>
          {LANGS.map(([key, name]) => (
            <Pressable key={key} accessibilityRole="button" accessibilityLabel={name} onPress={() => (setLang(key), router.replace("/welcome"))} style={s.row}>
              <Txt size={18} weight={500}>{name}</Txt>
              <Dot icon="next" back={C.white} color={C.ink} />
            </Pressable>
          ))}
        </View>
      </Sheet>
    </Sky>
  );
}
const s = StyleSheet.create({
  row: { height: 62, borderRadius: 31, backgroundColor: C.soft, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 24, paddingRight: 7 },
});
