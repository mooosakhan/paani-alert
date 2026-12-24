import { targetAdjective, type HelpReason } from "@paani/shared";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { JobFrame, JobMessage } from "@/components/job";
import { JobBones } from "@/components/Loader";
import { StaffOnly } from "@/components/StaffOnly";
import { Button, C, ErrorText, Field, Round, Title, Txt } from "@/components/ui";
import { api } from "@/lib/api";
import { goBack } from "@/lib/go-back";
import { useT } from "@/lib/i18n";
import { useJobs } from "@/lib/jobs";
import { useAction } from "@/lib/use-action";
import { timeLeft, useNow } from "@/lib/use-now";

const WHY: [HelpReason, string, string][] = [
  ["part", "I need a part", "The job stays with you."],
  ["unavailable", "I am not available", "The manager gives it to someone else."],
  ["bigger", "It needs a bigger repair", "The manager sends more help."],
];

export default function Stuck() {
  return <StaffOnly><StuckScreen /></StaffOnly>;
}

function StuckScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error: offline, reload } = useJobs();
  const now = useNow(data?.skew ?? 0);
  const [reason, setReason] = useState<HelpReason>("part");
  const [note, setNote] = useState("");
  const { busy, error, run } = useAction();
  const job = data?.jobs.find((j) => j.id === id);
  if (!data && !offline) return <JobFrame><JobBones /></JobFrame>;
  if (!job) return <JobMessage title={t("This job is not yours now")} text={t("The manager gave it to someone else.")} onPress={() => router.dismissTo("/jobs")} />;
  const label = t(reason === "unavailable" ? "Anything they should know? (optional)" : "Which part, or what happened?");
  const send = () =>
    run(async () => {
      await api("POST", `/tech/jobs/${job.id}/help`, { reason, note });
      if (reason === "unavailable") router.dismissTo("/jobs");
      else goBack("/jobs");
      void reload();
    });
  return (
    <JobFrame>
      <View style={{ paddingHorizontal: 16 }}><Round icon="back" label={t("Back")} onPress={() => goBack("/jobs")} /></View>
      <View style={{ flex: 1, gap: 8, paddingHorizontal: 12, paddingTop: 20 }}>
        <View style={{ paddingHorizontal: 8, paddingBottom: 10, gap: 8 }}>
          <Title>{t("What is stopping you?")}</Title>
          <Txt size={16} color={C.muted}>{job.problemTitle}, {job.asset.name}. {timeLeft(job.dueAt, now, t).text}.</Txt>
        </View>
        <View accessibilityRole="radiogroup" style={{ gap: 8 }}>
          {WHY.map(([key, title, text]) => (
            <Pressable key={key} accessibilityRole="radio" accessibilityState={{ checked: reason === key }} onPress={() => setReason(key)}
              style={{ flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 26, borderWidth: 2, borderColor: reason === key ? C.night : C.white, backgroundColor: C.white, paddingHorizontal: 18, paddingVertical: 15 }}>
              <View style={{ flex: 1 }}><Txt weight={500}>{t(title)}</Txt><Txt size={15} color={C.muted}>{t(text)}</Txt></View>
              <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: reason === key ? 8 : 2, borderColor: reason === key ? C.night : C.dot }} />
            </Pressable>
          ))}
        </View>
        <View style={{ borderRadius: 28, backgroundColor: C.white, paddingHorizontal: 12, paddingTop: 18, paddingBottom: 12 }}>
          <Field label={label} multiline maxLength={300} value={note} onChangeText={setNote} placeholder={t("For example: half-inch tap washer")} />
        </View>
        <Txt size={14} color={C.muted} style={{ paddingHorizontal: 8 }}>{t("The {target} clock keeps running, so tell the manager early.", { target: targetAdjective(job.targetHours) })}</Txt>
        <View style={{ marginTop: "auto", paddingTop: 16, gap: 10 }}>
          <ErrorText>{error}</ErrorText>
          <Button busy={busy} disabled={(reason !== "unavailable" && !note.trim())} onPress={send}>{t("Tell the manager")}</Button>
        </View>
      </View>
    </JobFrame>
  );
}
