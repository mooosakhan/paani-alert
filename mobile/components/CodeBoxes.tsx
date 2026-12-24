import { useState } from "react";
import { TextInput, View } from "react-native";
import { useT } from "@/lib/i18n";
import { C, Txt } from "./ui";

export function CodeBoxes({ value, onChange }: { value: string; onChange: (code: string) => void }) {
  const t = useT();
  const [on, setOn] = useState(false);
  return (
    <View>
      <View style={{ flexDirection: "row", gap: 7 }} importantForAccessibility="no-hide-descendants" aria-hidden>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <View key={i} style={{ flex: 1, height: 62, borderRadius: 20, backgroundColor: C.field, borderWidth: 2, borderColor: on && i === Math.min(value.length, 5) ? C.night : C.field, alignItems: "center", justifyContent: "center" }}>
            <Txt size={26} weight={500}>{value[i] ?? ""}</Txt>
          </View>
        ))}
      </View>
      <TextInput accessibilityLabel={t("6-digit code")} value={value} onChangeText={(v) => onChange(v.replace(/\D/g, "").slice(0, 6))} onFocus={() => setOn(true)} onBlur={() => setOn(false)}
        autoFocus keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code" caretHidden style={{ position: "absolute", inset: 0, opacity: 0.011, fontSize: 20 }} />
    </View>
  );
}
