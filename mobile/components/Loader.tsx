import type { ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { useT } from "@/lib/i18n";
import { useAction } from "@/lib/use-action";
import { Bone, FillingDrop, Late } from "./motion";
import { BLUE, Button, C, ErrorText, Title, Txt, tint } from "./ui";

// Skeleton ke gird: screen reader ko sirf "Loading..." sunai deta hai
export function Waiting({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={t("Loading...")} accessibilityLiveRegion="polite">
      <Late style={[{ gap: 8 }, style]}>{children}</Late>
    </View>
  );
}

export const RowBone = ({ size = 60, bar }: { size?: number; bar?: boolean }) => (
  <View style={{ borderRadius: 28, backgroundColor: C.white, padding: 12 }}>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
      <Bone style={{ width: size, height: size, borderRadius: 20 }} />
      <View style={{ flex: 1, gap: 10 }}><Bone style={{ width: "72%", height: 16 }} /><Bone style={{ width: "46%", height: 12 }} /></View>
    </View>
    {bar && <Bone style={{ marginHorizontal: 6, marginTop: 16, marginBottom: 6, height: 18 }} />}
  </View>
);
export const RowBones = ({ count = 3, ...row }: { count?: number; size?: number; bar?: boolean }) => (
  <Waiting>{Array.from({ length: count }, (_, i) => <RowBone key={i} {...row} />)}</Waiting>
);

// Kaam ka safha aur form: ooper bari surkhi, neeche khane
export const TitleBone = () => <View style={{ gap: 12, paddingHorizontal: 8, paddingBottom: 14 }}><Bone style={{ width: "76%", height: 34 }} /><Bone style={{ width: "52%", height: 16 }} /></View>;
export const JobBones = () => (
  <Waiting style={{ paddingHorizontal: 12, paddingTop: 68 }}>
    <TitleBone />
    <View style={{ flexDirection: "row", gap: 8 }}><Bone style={tile} /><Bone style={tile} /></View>
    <Bone style={{ height: 68, borderRadius: 26 }} />
  </Waiting>
);
const tile = { flex: 1, height: 300, borderRadius: 28 } as const;
export const FieldBones = ({ count }: { count: number }) => (
  <Waiting style={{ gap: 20 }}>
    {Array.from({ length: count }, (_, i) => <View key={i} style={{ gap: 10 }}><Bone style={{ width: 110, marginLeft: 4 }} /><Bone style={{ height: 54, borderRadius: 27 }} /></View>)}
  </Waiting>
);

// Poora khana khali ho (website ka safha khul raha ho): beech mein bharta hua qatra
export function DropLoader() {
  const t = useT();
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={t("Loading...")} style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center", backgroundColor: C.page }}>
      <Late style={{ alignItems: "center", gap: 14 }}>
        <FillingDrop color={BLUE} back={tint(BLUE, 0.2)} />
        <Txt size={16} weight={500} color={C.muted}>{t("Loading...")}</Txt>
      </Late>
    </View>
  );
}

// Kuch nahi aaya: wajah aur dobara koshish. page: poori screen khali ho.
export function Retry({ error, reload, page }: { error: string; reload: () => Promise<unknown>; page?: boolean }) {
  const t = useT();
  const { busy, run } = useAction();
  return (
    <View style={{ gap: 10 }}>
      {page && <Title size={34} style={{ paddingHorizontal: 6 }}>{t("This page did not load")}</Title>}
      <ErrorText>{error}</ErrorText>
      <Button busy={busy} onPress={() => run(reload)}>{t("Try again")}</Button>
    </View>
  );
}
