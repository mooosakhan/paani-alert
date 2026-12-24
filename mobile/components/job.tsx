import type { StaffReport } from "@paani/shared";
import { Image } from "expo-image";
import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fullUrl } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { Button, C, Tag, Title, Txt } from "./ui";

// Photo ka signed address har ghante badalta hai. cacheKey se phone wahi photo dobara nahi mangwata, aur internet ke baghair bhi dikhti hai.
export const Photo = ({ path, alt }: { path: string; alt: string }) => (
  <Image source={{ uri: fullUrl(path), cacheKey: path.split("?")[0] }} cachePolicy="disk" transition={200} accessibilityLabel={alt} contentFit="cover" style={{ position: "absolute", inset: 0 }} />
);
export const Left = ({ late, text }: { late: boolean; text: string }) => <Tag big tone={late ? "late" : "white"}>{text}</Tag>;
export function JobFrame({ children }: { children: ReactNode }) {
  const { top, bottom } = useSafeAreaInsets();
  return <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets style={{ flex: 1, backgroundColor: C.page }} contentContainerStyle={{ flexGrow: 1, paddingTop: top + 16, paddingBottom: bottom + 18 }}>{children}</ScrollView>;
}
export function JobMessage({ title, text, onPress }: { title: string; text: string; onPress: () => void }) {
  const t = useT();
  return (
    <JobFrame>
      <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 8 }}>
        <Title size={34} style={{ paddingHorizontal: 6 }}>{title}</Title>
        <Txt size={16} color={C.muted} style={{ paddingHorizontal: 6, marginTop: 10 }}>{text}</Txt>
        <Button style={{ marginTop: "auto" }} onPress={onPress}>{t("See my jobs")}</Button>
      </View>
    </JobFrame>
  );
}
export const placeOf = (job: StaffReport) => job.asset.name + (job.asset.routeLabel ? `, ${job.asset.routeLabel}` : "");
