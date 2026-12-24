import { formatHours, offerOf, type PublicRequest, type Track } from "@paani/shared";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RowBone, RowBones, Waiting } from "@/components/Loader";
import { Rise } from "@/components/motion";
import { TabBar, useFoot } from "@/components/TabBar";
import { BLUE, C, Icon, Round, Tag, TimeTicks, Title, Txt, tint } from "@/components/ui";
import { api, fullUrl } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { usePlace } from "@/lib/place";
import { loadSaved, type Saved } from "@/lib/saved";

type Loaded = { track?: Track; request?: PublicRequest } | null;
const STEPS = { received: "Received", visit: "Site visit", approved: "Approved", running: "Running", declined: "Declined" } as const;

export default function Reports() {
  const t = useT();
  const { top } = useSafeAreaInsets();
  const foot = useFoot();
  const { place } = usePlace();
  const asks = !!place && place.features.includes("requests") && place.acceptsReports;
  const truck = !place?.kinds.includes("water_point");
  const [saved, setSaved] = useState<Saved[] | null>(null);
  const [loaded, setLoaded] = useState<Record<string, Loaded>>({});
  useFocusEffect(useCallback(() => {
    let live = true;
    void loadSaved().then((all) => {
      if (!live) return;
      setSaved(all);
      for (const s of all) {
        const get = s.kind === "t" ? api<Track>("GET", `/public/track/${s.token}`).then((track) => ({ track })) : api<PublicRequest>("GET", `/public/requests/${s.token}`).then((request) => ({ request }));
        get.then((v) => v, () => null).then((v) => live && setLoaded((old) => ({ ...old, [s.token]: v ?? old[s.token] ?? null })));
      }
    });
    return () => void (live = false);
  }, []));
  return (
    <View style={{ flex: 1, paddingTop: top, backgroundColor: C.page }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 26, paddingBottom: foot + 84, gap: 8 }}>
        <View style={{ paddingHorizontal: 8, paddingBottom: 12, gap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <Title size={42} style={{ flexShrink: 1 }}>{t("My reports")}</Title>
            <Round icon="person" label={t("Profile")} onPress={() => router.push("/profile")} />
          </View>
          <Txt size={16} color={C.muted}>{t("Saved on this phone. No account needed.")}</Txt>
        </View>
        {saved?.length === 0 && <View style={[s.row, { padding: 20 }]}><Txt size={16}>{t("Nothing here yet. Scan the plate on a broken tap to send your first report.")}</Txt></View>}
        {!saved && <RowBones count={2} size={66} />}
        {saved?.map((item) => loaded[item.token] === undefined
          ? <Waiting key={item.token}><RowBone size={66} bar={item.kind === "t"} /></Waiting>
          : <Rise key={item.token} from={6}><Row item={item} value={loaded[item.token]} /></Rise>)}
        {asks && (
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/ask/[slug]", params: { slug: place.slug } })} style={[s.ask, { backgroundColor: BLUE }]}>
            {!truck && <Image source={require("../assets/clay-matka.webp")} style={{ position: "absolute", right: -34, bottom: -48, width: 210, height: 210 }} />}
            <Txt size={24} weight={500} tight color={C.white}>{t(truck ? "No water\nat home?" : "No water point\nnear you?")}</Txt>
            <View style={s.askButton}><Txt size={15} weight={500}>{t(truck ? "Ask for a tanker" : `Ask for a new ${offerOf(place).name}`)}</Txt></View>
          </Pressable>
        )}
      </ScrollView>
      <TabBar on="reports" />
    </View>
  );
}

function Row({ item, value }: { item: Saved; value: Loaded }) {
  const t = useT();
  const { track, request } = value ?? {};
  const photo = track && (track.resolvePhotoUrl ?? track.photoUrl);
  const kind = track?.asset.kind ?? request?.kind;
  const title = track ? track.problemTitle : request ? t(kind === "truck" ? "Water tanker" : `New ${offerOf(request).name}`) : t("Could not load this one");
  const where = track ? track.asset.name : request && `${request.areaName}, ${request.landmark}`;
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/page", params: { path: `/o/${item.slug}/${item.kind}/${item.token}` } })} style={s.row}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <View style={[s.thumb, { backgroundColor: tint(BLUE) }]}>
          {photo ? <Image source={{ uri: fullUrl(photo), cacheKey: photo.split("?")[0] }} transition={200} style={{ width: 66, height: 66 }} /> : <Icon name={kind === "truck" ? "truck" : track ? "tap" : "requests"} size={30} />}
        </View>
        <View style={{ flex: 1 }}>
          <Txt size={18} weight={500} style={{ lineHeight: 23 }}>{title}</Txt>
          {where && <Txt size={15} color={C.muted}>{where}</Txt>}
        </View>
        <View>
          {track && <Status track={track} />}
          {request && <Tag tone={request.status === "running" ? "fixed" : request.status === "declined" ? "quiet" : "repair"}>{STEPS[request.status]}</Tag>}
        </View>
      </View>
      {track && track.status !== "resolved" && <View style={{ paddingHorizontal: 6, paddingTop: 14, paddingBottom: 6 }}><TimeTicks createdAt={track.createdAt} dueAt={track.dueAt} now={Date.parse(track.now)} /></View>}
    </Pressable>
  );
}
function Status({ track }: { track: Track }) {
  if (track.status === "resolved") {
    return <Tag tone="fixed">{`${track.closeWith === "answer" ? "Answered" : "Fixed"} in ${formatHours(Date.parse(track.resolvedAt ?? track.now) - Date.parse(track.createdAt))}`}</Tag>;
  }
  const left = Date.parse(track.dueAt) - Date.parse(track.now);
  return left > 0 ? <Tag>{`${formatHours(left)} left`}</Tag> : <Tag tone="broken">{`${formatHours(-left)} late`}</Tag>;
}

const s = StyleSheet.create({
  row: { borderRadius: 28, backgroundColor: C.white, padding: 12 },
  thumb: { width: 66, height: 66, borderRadius: 20, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  ask: { minHeight: 172, borderRadius: 30, overflow: "hidden", padding: 20, justifyContent: "space-between", alignItems: "flex-start", gap: 20 },
  askButton: { height: 48, borderRadius: 24, paddingHorizontal: 20, backgroundColor: C.white, justifyContent: "center" },
});
