import { router, useFocusEffect } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TabBar, useFoot } from "@/components/TabBar";
import { Button, C, Dot, Note, Round, Title, Txt, useBrand } from "@/components/ui";
import { goBack } from "@/lib/go-back";
import { LANGS, useLang, useT } from "@/lib/i18n";
import { useJobs } from "@/lib/jobs";
import { usePlace } from "@/lib/place";
import { useQueue } from "@/lib/queue";
import { forgetSaved, loadSaved } from "@/lib/saved";
import { useSession } from "@/lib/session";

const ROLES = { technician: "Technician", manager: "Manager", org_owner: "Owner", platform_owner: "Super admin" } as const;

export default function Profile() {
  const t = useT();
  const { top } = useSafeAreaInsets();
  const foot = useFoot();
  const { me } = useSession();
  return (
    <View style={{ flex: 1, paddingTop: top, backgroundColor: C.page }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingTop: me ? 26 : 16, paddingBottom: foot + (me ? 84 : 24), gap: 8 }}>
        {!me && <View style={{ paddingHorizontal: 4, paddingBottom: 14 }}><Round icon="back" label={t("Back")} onPress={() => goBack()} /></View>}
        <Title size={42} style={{ paddingHorizontal: 8, paddingBottom: 12 }}>{t("Profile")}</Title>
        {me ? <StaffPart /> : <GuestPart />}
      </ScrollView>
      {me && <TabBar on="profile" />}
    </View>
  );
}

function StaffPart() {
  const t = useT();
  const me = useSession().me!;
  const { signOut } = useSession();
  const { data, owner } = useJobs();
  const waiting = useQueue().list.filter((w) => w.owner === owner).length;
  const [leaving, setLeaving] = useState(false);
  const areas = me.org?.areas.filter((a) => me.areaKeys.includes(a.key)).map((a) => a.name) ?? [];
  const leave = async () => {
    setLeaving(true);
    await signOut();
    router.dismissTo("/");
  };
  return (
    <>
      <Who name={me.user.name} text={me.user.email} />
      <View style={s.card}>
        <Fact label={t("Role")}>{t(ROLES[me.role])}</Fact>
        {me.org && <Fact label={t("Organization")}>{me.org.name}</Fact>}
        {me.role === "technician" && areas.length > 0 && <Fact label={t("Your areas")}>{areas.join(", ")}</Fact>}
        {data && <Fact label={t("Done in 30 days")}>{String(data.done.length)}</Fact>}
      </View>
      <Languages />
      {waiting > 0 && <Note>{t("Some repairs are still waiting to send. They stay on this phone and go when you sign in again.")}</Note>}
      <Button kind="soft" icon="logout" disabled={leaving} style={{ backgroundColor: C.white }} onPress={() => void leave()}>{t(leaving ? "Signing out..." : "Sign out")}</Button>
    </>
  );
}

// Aam bande ka account nahi hota: us ki reports sirf is phone mein hain. Sign out ki jagah unhein phone se hata sakta hai.
function GuestPart() {
  const t = useT();
  const { place, orgs, choose } = usePlace();
  const [count, setCount] = useState<number | null>(null);
  const [sure, setSure] = useState(false);
  useFocusEffect(useCallback(() => void loadSaved().then((all) => setCount(all.length)), []));
  const more = !!place && (orgs?.filter((o) => o.features.includes("publicMap")).length ?? 0) > 1;
  const clear = async () => {
    await forgetSaved();
    setCount(0);
    setSure(false);
  };
  return (
    <>
      <Who text={t("Your reports are saved on this phone only.")} />
      <Row title={t("My reports")} text={count === null ? "" : count ? t("{n} on this phone", { n: count }) : t("None yet")} onPress={() => router.replace("/reports")} />
      {more && <Row title={place.name} text={t("Change who looks after your water")} onPress={() => (choose(null), router.dismissTo("/home"))} />}
      <Row title={t("Staff sign in")} text={t("For technicians.")} onPress={() => router.push("/sign-in")} />
      <Languages />
      {!!count && !sure && <Button kind="soft" icon="logout" style={{ backgroundColor: C.white }} onPress={() => setSure(true)}>{t("Remove my reports")}</Button>}
      {sure && (
        <View style={[s.card, { padding: 16, gap: 10 }]}>
          <Txt weight={500} style={{ paddingHorizontal: 6 }}>{t("Remove your reports from this phone?")}</Txt>
          <Txt size={15} color={C.muted} style={{ paddingHorizontal: 6, paddingBottom: 6 }}>{t("The repairs go on, but you cannot follow them here any more.")}</Txt>
          <Button onPress={() => void clear()}>{t("Yes, remove them")}</Button>
          <Button kind="soft" onPress={() => setSure(false)}>{t("Keep them")}</Button>
        </View>
      )}
    </>
  );
}

function Who({ name, text }: { name?: string; text: string }) {
  const t = useT();
  const brand = useBrand();
  return (
    <View style={[s.card, s.line]}>
      <Dot icon="person" size={62} icon2={28} back={brand} />
      <View style={{ flex: 1 }}>
        <Txt size={20} weight={500} numberOfLines={1}>{name ?? t("No account needed")}</Txt>
        <Txt size={15} color={C.muted}>{text}</Txt>
      </View>
    </View>
  );
}
const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 20, paddingHorizontal: 8, paddingVertical: 9 }}>
    <Txt size={15} color={C.muted}>{label}</Txt>
    <Txt size={15} weight={500} style={{ flexShrink: 1, textAlign: "right" }}>{children}</Txt>
  </View>
);
const Row = ({ title, text, onPress }: { title: string; text: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.card, s.line, pressed && { opacity: 0.85 }]}>
    <View style={{ flex: 1, paddingLeft: 8 }}>
      <Txt size={18} weight={500}>{title}</Txt>
      <Txt size={15} color={C.muted}>{text}</Txt>
    </View>
    <Dot icon="next" back={C.field} color={C.ink} />
  </Pressable>
);
function Languages() {
  const { lang, setLang, t } = useLang();
  return (
    <View style={[s.card, { gap: 10 }]}>
      <Txt size={15} color={C.muted} style={{ paddingHorizontal: 8, paddingTop: 4 }}>{t("Language")}</Txt>
      <View accessibilityRole="radiogroup" style={{ flexDirection: "row", gap: 7 }}>
        {LANGS.map(([key, name]) => (
          <Pressable key={key} accessibilityRole="radio" accessibilityState={{ checked: lang === key }} onPress={() => setLang(key)} style={[s.lang, lang === key && { backgroundColor: C.night }]}>
            <Txt size={15} weight={500} color={lang === key ? C.white : C.ink}>{name}</Txt>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: 28, backgroundColor: C.white, padding: 12 },
  line: { flexDirection: "row", alignItems: "center", gap: 14 },
  lang: { flex: 1, height: 46, borderRadius: 23, backgroundColor: C.field, alignItems: "center", justifyContent: "center" },
});
