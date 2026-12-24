import { formatHours, type StaffReport } from "@paani/shared";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Left, Photo } from "@/components/job";
import { Retry, RowBone, Waiting } from "@/components/Loader";
import { Bone, Rise, Spinner } from "@/components/motion";
import { StaffOnly } from "@/components/StaffOnly";
import { TabBar, useFoot } from "@/components/TabBar";
import { BLUE, C, Dot, ErrorText, Icon, Note, Tag, TextButton, TimeTicks, Title, Txt, tint } from "@/components/ui";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { useJobs } from "@/lib/jobs";
import { dismissProblem, useQueue } from "@/lib/queue";
import { useAction } from "@/lib/use-action";
import { timeLeft, useNow } from "@/lib/use-now";

const open = (id: string) => router.push({ pathname: "/job/[id]", params: { id } });

export default function Jobs() {
  return <StaffOnly><JobsScreen /></StaffOnly>;
}

function JobsScreen() {
  const t = useT();
  const { top } = useSafeAreaInsets();
  const foot = useFoot();
  const { data, stale, error, reload, owner } = useJobs();
  const queue = useQueue();
  const now = useNow(data?.skew ?? 0);
  const [pulling, setPulling] = useState(false);
  const { busy, error: failed, run } = useAction();
  const [waited] = useState(!data);
  useFocusEffect(useCallback(() => void reload(), [reload]));

  const waiting = queue.list.filter((w) => w.owner === owner);
  const jobs = data?.jobs.filter((j) => !waiting.some((w) => w.jobId === j.id)) ?? [];
  const n = jobs.length;
  const truck = jobs[0]?.kind === "truck";
  // Aaj: jin ka waqt agle 24 ghante mein khatam hota hai
  const today = jobs.filter((j) => Date.parse(j.dueAt) - now < 24 * 3_600_000).length;
  const count = today || n;
  const title = `${count === 1 ? "One" : "{n}"} ${truck ? "report" : "tap"}${count === 1 ? "" : "s"}\nto ${truck ? "answer" : "fix"}${today ? " today" : ""}`;
  const hour = (new Date(now).getUTCHours() + 5) % 24; // Karachi
  const hello = hour >= 4 && hour < 12 ? "Good morning" : hour >= 12 && hour < 17 ? "Good afternoon" : "Good evening";
  const available = data?.isAvailable ?? true;
  return (
    <View style={{ flex: 1, backgroundColor: C.page }}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingTop: top + 24, paddingBottom: foot + 84 }}
      refreshControl={<RefreshControl colors={[BLUE]} tintColor={BLUE} refreshing={pulling} onRefresh={async () => (setPulling(true), await reload(), setPulling(false))} />}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12, paddingHorizontal: 18, paddingBottom: 18 }}>
        <View style={{ flexShrink: 1 }}>
          <Txt size={16} color={C.muted}>{t(hello)}</Txt>
          {data ? <Title size={40} style={{ marginTop: 6 }}>{n === 0 ? t("Nothing to fix\nright now") : t(title, { n: count })}</Title>
            : error ? <Title size={34} style={{ marginTop: 6 }}>{t("This page did not load")}</Title>
            : <Waiting style={{ marginTop: 12, gap: 10 }}><Bone style={{ width: 230, height: 34 }} /><Bone style={{ width: 150, height: 34 }} /></Waiting>}
        </View>
        {data && (
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: available, busy }} disabled={busy}
            onPress={() => run(async () => (await api("PATCH", "/tech/availability", { isAvailable: !available }), await reload()))}
            style={{ height: 46, borderRadius: 23, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: available ? C.night : C.white }}>
            {busy && <Spinner size={16} color={available ? C.white : C.ink} />}
            <Txt size={15} weight={500} color={available ? C.white : C.ink}>{t(available ? "Available" : "Off today")}</Txt>
          </Pressable>
        )}
      </View>
      <View style={{ gap: 8, paddingHorizontal: 12 }}>
        {stale && <Note>{t("No internet. You may be seeing old information.")}</Note>}
        {!data && (error ? <Retry error={error} reload={reload} /> : (
          <Waiting>
            <View style={{ borderRadius: 34, backgroundColor: C.white, padding: 10, paddingBottom: 20 }}>
              <Bone style={{ height: 296, borderRadius: 26 }} />
              <View style={{ paddingHorizontal: 8, paddingTop: 20, gap: 12 }}><Bone style={{ width: "62%", height: 24 }} /><Bone style={{ width: "44%" }} /><Bone style={{ height: 20 }} /></View>
            </View>
            <RowBone size={66} bar />
          </Waiting>
        ))}
        <ErrorText>{failed}</ErrorText>
        {queue.problems.map((p) => (
          <View key={p.jobId} accessibilityRole="alert" style={{ backgroundColor: C.brokenBg, borderRadius: 28, paddingHorizontal: 20, paddingVertical: 16, gap: 4 }}>
            <Txt weight={500} color={C.broken}>{t("Could not send")}: {p.title}</Txt>
            <Txt size={15}>{p.message}</Txt>
            <View style={{ alignItems: "flex-start" }}><TextButton onPress={() => dismissProblem(p.jobId)}>{t("OK")}</TextButton></View>
          </View>
        ))}
        {waiting.map((w) => (
          <View key={w.jobId} style={{ backgroundColor: C.white, borderRadius: 28, padding: 12, flexDirection: "row", gap: 14, alignItems: "center" }}>
            <View style={{ width: 60, height: 60, borderRadius: 20, backgroundColor: C.repairBg, alignItems: "center", justifyContent: "center" }}><Icon name="arrow" size={24} color={C.repair} /></View>
            <View style={{ flex: 1 }}>
              <Txt weight={500} numberOfLines={1}>{w.title}, {w.place}</Txt>
              <Txt size={15} weight={500} color={C.repair}>{t("Waiting to send")}</Txt>
              <Txt size={14} color={C.muted}>{t("It goes by itself when the internet is back.")}</Txt>
            </View>
          </View>
        ))}
        {!available && <Txt size={15} color={C.muted} style={{ paddingHorizontal: 8 }}>{t("New jobs go to someone else until you are available again.")}</Txt>}
        {jobs[0] && <Rise when={waited}><BigJob job={jobs[0]} now={now} /></Rise>}
        {jobs.slice(1).map((j, i) => <Rise key={j.id} when={waited} delay={Math.min(i + 1, 5) * 50}><SmallJob job={j} now={now} /></Rise>)}
        {data && n === 0 && available && <View style={{ backgroundColor: C.white, borderRadius: 28, padding: 20 }}><Txt size={16}>{t("New jobs from your areas show here by themselves.")}</Txt></View>}
      </View>
      {!!data?.done.length && (
        <>
          <Title size={20} style={{ letterSpacing: -0.5, paddingHorizontal: 18, paddingTop: 22, paddingBottom: 12 }}>{t("Done in 30 days")}</Title>
          <View style={{ marginHorizontal: 12, gap: 8 }}>
            {data.done.map((j) => (
              <View key={j.id} style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 12, borderRadius: 28, backgroundColor: C.white }}>
                <Thumb job={j} size={60} />
                <View style={{ flex: 1 }}>
                  <Txt weight={500} numberOfLines={1}>{j.problemTitle}</Txt>
                  <Txt size={14} color={C.muted} numberOfLines={1}>{j.asset.name}, {t("in {time}", { time: formatHours(Date.parse(j.resolvedAt!) - Date.parse(j.createdAt)) })}</Txt>
                </View>
                <Dot icon="check" size={32} icon2={18} stroke={2.2} />
              </View>
            ))}
          </View>
        </>
      )}
    </ScrollView>
    <TabBar on="jobs" />
    </View>
  );
}

function Thumb({ job, size }: { job: StaffReport; size: number }) {
  const src = job.resolvePhotoUrl ?? job.photoUrl;
  return (
    <View style={{ width: size, height: size, borderRadius: 20, overflow: "hidden", backgroundColor: tint(BLUE), alignItems: "center", justifyContent: "center" }}>
      {src ? <Photo path={src} alt="" /> : <Icon name={job.kind === "truck" ? "truck" : "tap"} size={size * 0.44} />}
    </View>
  );
}
function BigJob({ job, now }: { job: StaffReport; now: number }) {
  const t = useT();
  return (
    <Pressable accessibilityRole="button" onPress={() => open(job.id)} style={{ borderRadius: 34, backgroundColor: C.white, padding: 10, paddingBottom: 16 }}>
      <View style={{ height: 296, borderRadius: 26, overflow: "hidden", backgroundColor: BLUE, alignItems: "center", justifyContent: "center" }}>
        {job.photoUrl ? <Photo path={job.photoUrl} alt={t("Photo sent with the report")} /> : <Icon name={job.kind === "truck" ? "truck" : "tap"} size={84} stroke={1.1} color={C.white} />}
        <View style={{ position: "absolute", top: 12, left: 12 }}><Left {...timeLeft(job.dueAt, now, t)} /></View>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 8, paddingTop: 18 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size={25} weight={500} style={{ letterSpacing: -0.9 }} numberOfLines={1}>{job.problemTitle}</Txt>
          <Txt size={16} color={C.muted} numberOfLines={1}>{job.asset.name}</Txt>
        </View>
        <Dot icon="arrow" size={54} icon2={24} back={BLUE} color={C.white} />
      </View>
      <View style={{ paddingHorizontal: 8, paddingTop: 18 }}><TimeTicks createdAt={job.createdAt} dueAt={job.dueAt} now={now} height={22} /></View>
    </Pressable>
  );
}
function SmallJob({ job, now }: { job: StaffReport; now: number }) {
  const time = timeLeft(job.dueAt, now, useT());
  return (
    <Pressable accessibilityRole="button" onPress={() => open(job.id)} style={{ borderRadius: 28, backgroundColor: C.white, padding: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <Thumb job={job} size={66} />
        <View style={{ flex: 1 }}>
          <Txt size={18} weight={500} numberOfLines={1}>{job.problemTitle}</Txt>
          <Txt size={15} color={C.muted} numberOfLines={1}>{job.asset.name}</Txt>
        </View>
        <View><Tag tone={time.late ? "broken" : "quiet"}>{time.text}</Tag></View>
      </View>
      <View style={{ paddingHorizontal: 6, paddingTop: 14, paddingBottom: 6 }}><TimeTicks createdAt={job.createdAt} dueAt={job.dueAt} now={now} /></View>
    </Pressable>
  );
}
