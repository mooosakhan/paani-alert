import { offerOf, PEOPLE_RANGES, type Kind } from "@paani/shared";
import * as Location from "expo-location";
import { router, useLocalSearchParams } from "expo-router";
import { useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FieldBones, Retry, TitleBone, Waiting } from "@/components/Loader";
import { Spinner } from "@/components/motion";
import { Button, C, Chip, ErrorText, Field, Icon, Label, Round, TextButton, Title, Txt } from "@/components/ui";
import { api } from "@/lib/api";
import { deviceId } from "@/lib/device";
import { goBack } from "@/lib/go-back";
import { useT } from "@/lib/i18n";
import { usePlace } from "@/lib/place";
import { remember } from "@/lib/saved";
import { useAction } from "@/lib/use-action";

const MANY = 14;

// Website ke /ask wala hi form, app ke andar. Bhejne ke baad jawab usi tracking safhe par.
export default function AskForm() {
  const t = useT();
  const { top, bottom } = useSafeAreaInsets();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { orgs, error: offline, reload } = usePlace();
  const org = orgs?.find((o) => o.slug === slug && o.features.includes("requests") && o.acceptsReports);
  const [picked, setKind] = useState<Kind | null>(null);
  const [areaKey, setArea] = useState("");
  const [find, setFind] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [need, setNeed] = useState("");
  const [landmark, setLandmark] = useState("");
  const [place, setPlace] = useState<{ lat: number; lng: number } | null>(null);
  const [people, setPeople] = useState("");
  const [source, setSource] = useState("");
  const [phone, setPhone] = useState("");
  const { busy, error, setError, run } = useAction();
  const finding = useAction();
  const kind = picked ?? org?.kinds[0];
  const truck = kind === "truck";
  const what = truck ? "water tanker" : offerOf(org ?? {}).name;
  const choices = truck ? [] : offerOf(org ?? {}).choices;

  // Bohat se ilaqe hon to pehle chand, phir naam likh kar ya "Show all". "Another district" hamesha saamne.
  const many = (org?.areas.length ?? 0) > MANY;
  const word = find.trim().toLowerCase();
  const all = org?.areas ?? [];
  const found = word ? all.filter((a) => a.name.toLowerCase().includes(word)) : all;
  const areas = !many ? all : areaKey ? all.filter((a) => a.key === areaKey) : [...found.filter((a) => a.key !== "other").slice(0, showAll ? undefined : 8), ...all.filter((a) => a.key === "other")];
  const more = many && !areaKey && !showAll && found.length > 8;

  const here = () =>
    finding.run(async () => {
      try {
        const answer = await Location.requestForegroundPermissionsAsync();
        if (!answer.granted) throw new Error();
        const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        setPlace({ lat: coords.latitude, lng: coords.longitude });
      } catch {
        throw new Error(t("We could not read your location. The landmark is enough."));
      }
    });
  const send = () =>
    run(async () => {
      if (!org) return;
      const { token } = await api<{ token: string }>("POST", `/public/orgs/${org.slug}/requests`, {
        deviceId: await deviceId(), kind, areaKey: areaKey || undefined, need: choices.length ? need : "", landmark, people: people || undefined, source, phone, ...place,
      });
      await remember({ kind: "r", token, slug: org.slug });
      router.replace({ pathname: "/page", params: { path: `/o/${org.slug}/r/${token}` } });
    });
  // Badalte hi purani ghalti ki likhai hat jaye
  const set = <V,>(change: (v: V) => void) => (v: V) => (setError(""), change(v));

  return (
    <>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, backgroundColor: C.page }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingTop: top }} bounces={false}>
          <View style={{ paddingHorizontal: 16, paddingTop: 16 }}><Round icon="back" label={t("Back")} onPress={() => goBack("/ask")} /></View>
          <View style={{ paddingHorizontal: 22, paddingTop: 20, paddingBottom: 20, gap: 8 }}>
            {orgs && <Title>{t(org ? `Ask for a ${what}` : "Requests are closed")}</Title>}
            {!orgs && !offline && <View style={{ marginHorizontal: -8 }}><Waiting><TitleBone /></Waiting></View>}
            {org && <Txt size={16} color={C.muted}>{t("Tell {name} where clean water is needed.", { name: org.name })}</Txt>}
            {!orgs && offline && <Retry page error={offline} reload={reload} />}
          </View>
          {!orgs && !offline && <View style={{ flexGrow: 1, backgroundColor: C.white, borderTopLeftRadius: 36, borderTopRightRadius: 36, paddingHorizontal: 16, paddingTop: 26 }}><FieldBones count={5} /></View>}
          {org && (
            <View style={{ flexGrow: 1, backgroundColor: C.white, borderTopLeftRadius: 36, borderTopRightRadius: 36, paddingHorizontal: 16, paddingTop: 26, paddingBottom: bottom + 18, gap: 18 }}>
              {org.kinds.length > 1 && (
                <Pick label={t("What do you need?")}>
                  {org.kinds.map((k) => <Chip key={k} on={k === kind} onPress={() => (setError(""), setKind(k))}>{t(k === "truck" ? "Water tanker" : "Water point")}</Chip>)}
                </Pick>
              )}
              {choices.length > 0 && <Pick label={t("What would help most?")}>{choices.map((c) => <Chip key={c} on={c === need} onPress={() => (setError(""), setNeed(c))}>{t(c)}</Chip>)}</Pick>}
              <View style={{ gap: 9 }}>
                {many && !areaKey ? <Field label={t("Area")} value={find} onChangeText={set(setFind)} placeholder={t("Type the name of your area")} autoCorrect={false} maxLength={60} /> : <Label>{t("Area")}</Label>}
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  {areas.map((a) => <Chip key={a.key} on={a.key === areaKey} onPress={() => (setError(""), setArea(many && areaKey ? "" : a.key))}>{t(a.name)}</Chip>)}
                  {more && <TextButton underline onPress={() => setShowAll(true)}>{t("Show all")}</TextButton>}
                </View>
                {many && !areaKey && word !== "" && found.length === 0 && <Txt size={14} color={C.muted} style={{ paddingLeft: 4 }}>{t("No area with this name. Try a bigger area nearby.")}</Txt>}
              </View>
              <View style={{ gap: 9 }}>
                <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
                  <View style={{ flex: 1 }}><Field label={t("Closest landmark")} value={landmark} onChangeText={set(setLandmark)} placeholder={t("For example: near the school")} maxLength={120} /></View>
                  <Pressable accessibilityRole="button" accessibilityLabel={t(place ? "Your location is added." : "Use my location")} disabled={finding.busy} onPress={here}
                    style={{ width: 54, height: 54, borderRadius: 27, alignItems: "center", justifyContent: "center", backgroundColor: place ? C.fixed : C.night }}>
                    {finding.busy ? <Spinner color={C.white} /> : <Icon name={place ? "check" : "locate"} color={C.white} />}
                  </Pressable>
                </View>
                {place && <Txt size={14} color={C.fixed} style={{ paddingLeft: 4 }}>{t("Your location is added.")}</Txt>}
                <ErrorText>{finding.error}</ErrorText>
              </View>
              <Pick label={t("How many people would use it?")}>{PEOPLE_RANGES.map((p) => <Chip key={p} on={p === people} onPress={() => (setError(""), setPeople(p))}>{t(p)}</Chip>)}</Pick>
              <Field label={t("Where do people get water now?")} multiline value={source} onChangeText={set(setSource)} placeholder={t("For example: a tanker, twice a week")} maxLength={300} />
              <View style={{ gap: 7 }}>
                <Field label={t("Phone number")} value={phone} onChangeText={set(setPhone)} placeholder="03XX XXXXXXX" keyboardType="phone-pad" autoComplete="tel" maxLength={20} />
                <Txt size={13} color={C.muted} style={{ paddingLeft: 4 }}>{t("Only the manager sees it, to plan the visit.")}</Txt>
              </View>
              <View style={{ marginTop: "auto", gap: 10 }}>
                <ErrorText>{error && t(error)}</ErrorText>
                <Button busy={busy} onPress={send}>{t(busy ? "Sending..." : "Send request")}</Button>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}
const Pick = ({ label, children }: { label: string; children: ReactNode }) => (
  <View style={{ gap: 9 }}><Label>{label}</Label><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{children}</View></View>
);
