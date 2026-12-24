import { Redirect, router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TabBar, useFoot } from "@/components/TabBar";
import { Retry, RowBones } from "@/components/Loader";
import { Rise } from "@/components/motion";
import { BLUE, C, Dot, Icon, Round, Title, Txt } from "@/components/ui";
import { WebPage } from "@/components/WebPage";
import { useT } from "@/lib/i18n";
import { useJobs } from "@/lib/jobs";
import { usePlace } from "@/lib/place";
import { readPath } from "@/lib/saved";
import { useSession } from "@/lib/session";
import { hasMap, staffHome } from "@/lib/staff-home";

export default function Home() {
  const { me } = useSession();
  if (!me) return <GuestMap />;
  return me.org && hasMap(me) ? <StaffMap slug={me.org.slug} /> : <Redirect href={staffHome(me)} />;
}

// Staff ka map: report ka button nahi. Jis point par is technician ka kaam hai us par "Open your job".
function StaffMap({ slug }: { slug: string }) {
  const t = useT();
  const { top } = useSafeAreaInsets();
  const foot = useFoot();
  const { data } = useJobs();
  // Sirf khulte waqt: baad mein address badle to map dobara load hoga
  const [path] = useState(() => `/o/${slug}/map?app=1&staff=1&jobs=${encodeURIComponent([...new Set(data?.jobs.map((j) => j.asset.code))].join(","))}`);
  return (
    <View style={{ flex: 1, paddingTop: top, paddingBottom: foot, backgroundColor: C.page }}>
      <WebPage
        path={path}
        onPath={(url) => {
          const at = readPath(url);
          if (!at || at.page === "map") return false;
          const job = at.page === "p" && data?.jobs.find((j) => j.asset.code === decodeURIComponent(at.id));
          if (job) router.push({ pathname: "/job/[id]", params: { id: job.id } });
          else if (at.page === "p") Alert.alert(t("This job is not yours now"));
          return true;
        }}
      />
      <TabBar on="map" />
    </View>
  );
}

function GuestMap() {
  const t = useT();
  const { top } = useSafeAreaInsets();
  const foot = useFoot();
  const { place, orgs, error, choose, reload } = usePlace();
  const [waited] = useState(!orgs);
  const maps = orgs?.filter((o) => o.features.includes("publicMap"));
  return (
    <View style={{ flex: 1, paddingTop: top, paddingBottom: foot, backgroundColor: C.page }}>
      {place ? (
        <WebPage
          key={place.slug}
          path={`/o/${place.slug}/map?app=1`} // app=1: chhota card, aur website ki apni patti nahi
          onPath={(url) => {
            const at = readPath(url);
            if (!at || at.page === "map") return false;
            if (at.page === "ask") router.push({ pathname: "/ask/[slug]", params: { slug: at.slug } });
            else if (at.page) router.push({ pathname: "/page", params: { path: `/o/${at.slug}/${at.page}${at.id && `/${at.id}`}` } });
            return true;
          }}
        />
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 14, paddingBottom: 84, gap: 8 }}>
          <View style={{ alignItems: "flex-end", paddingBottom: 8 }}><Round icon="person" label={t("Profile")} onPress={() => router.push("/profile")} /></View>
          {maps && maps.length > 0 && <Title style={{ paddingHorizontal: 8, marginBottom: 14 }}>{t("Who looks after your water?")}</Title>}
          {maps?.map((o, i) => (
            <Rise key={o.slug} when={waited} delay={i * 50}>
            <Pressable accessibilityRole="button" onPress={() => choose(o)} style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 12, borderRadius: 28, backgroundColor: C.white }}>
              <View style={{ width: 60, height: 60, borderRadius: 20, backgroundColor: BLUE, alignItems: "center", justifyContent: "center" }}><Icon name="drop" size={26} color="#fff" /></View>
              <Txt size={18} weight={500} style={{ flex: 1 }}>{o.name}</Txt>
              <Dot icon="next" back={C.field} color={C.ink} />
            </Pressable>
            </Rise>
          ))}
          {!orgs && !error && <RowBones />}
          {!orgs && error && <Retry page error={error} reload={reload} />}
        </ScrollView>
      )}
      <TabBar on="map" />
    </View>
  );
}
