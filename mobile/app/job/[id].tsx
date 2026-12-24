import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { JobFrame, JobMessage, Left, Photo, placeOf } from "@/components/job";
import { JobBones, Retry } from "@/components/Loader";
import { Spinner } from "@/components/motion";
import { StaffOnly } from "@/components/StaffOnly";
import { BLUE, Button, C, Dot, ErrorText, Field, Note, Round, Tag, TextButton, Title, Txt, tint } from "@/components/ui";
import { goBack } from "@/lib/go-back";
import { useT } from "@/lib/i18n";
import { useJobs } from "@/lib/jobs";
import { keepPhoto } from "@/lib/photo-file";
import { addToQueue, useQueue } from "@/lib/queue";
import { takePhoto } from "@/lib/take-photo";
import { useAction } from "@/lib/use-action";
import { timeLeft, useNow } from "@/lib/use-now";

export default function Job() {
  return <StaffOnly><JobScreen /></StaffOnly>;
}

function JobScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error: offline, reload, owner } = useJobs();
  const queue = useQueue();
  const now = useNow(data?.skew ?? 0);
  const [photo, setPhoto] = useState<string | null>(null);
  const [text, setText] = useState("");
  const { busy, doing, error, run } = useAction();
  const home = () => router.dismissTo("/jobs");

  const job = data?.jobs.find((j) => j.id === id);
  if (!data) {
    return (
      <JobFrame>
        {offline ? (
          <View style={{ paddingHorizontal: 16, gap: 24 }}><Round icon="back" label={t("Back")} onPress={() => goBack("/jobs")} /><Retry page error={offline} reload={reload} /></View>
        ) : <JobBones />}
      </JobFrame>
    );
  }
  const done = data.done.find((j) => j.id === id);
  if (done || queue.list.some((w) => w.jobId === id)) return <JobMessage title={t("This job is done")} text={done ? `${done.problemTitle}, ${done.asset.name}` : t("Waiting to send")} onPress={home} />;
  if (!job) return <JobMessage title={t("This job is not yours now")} text={t("The manager gave it to someone else.")} onPress={home} />;

  const answer = job.closeWith === "answer";
  const { lat, lng } = job.asset;
  const pick = (from: "camera" | "gallery") => run(async () => setPhoto((await takePhoto(from)) ?? photo), "photo");
  const finish = () =>
    run(async () => {
      // Hamesha pehle phone mein mehfooz, phir bhejna: beech mein internet jaye to bhi kaam zaya nahi hota
      await addToQueue({ jobId: job.id, owner, title: job.problemTitle, place: job.asset.name, photo: photo && !answer ? await keepPhoto(photo) : null, photoId: null, answerText: answer ? text.trim() : null });
      void reload();
      home();
    }, "finish");
  return (
    <JobFrame>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 }}>
        <Round icon="back" label={t("Back")} onPress={() => goBack("/jobs")} />
        <Left {...timeLeft(job.dueAt, now, t)} />
      </View>
      <View style={{ flex: 1, gap: 8, paddingHorizontal: 12, paddingTop: 20 }}>
        <View style={{ paddingHorizontal: 8, paddingBottom: 10, gap: 6 }}>
          <Title size={38}>{job.problemTitle}</Title>
          <Txt color={C.muted}>{placeOf(job)}</Txt>
        </View>
        {job.help && (
          <Note tone={job.help.partSentAt ? "fixed" : "repair"}>{t(job.help.partSentAt ? "{note}: on its way" : "You asked for: {note}. The manager can see it.", { note: job.help.note })}</Note>
        )}
        {answer ? (
          <>
            {job.photoUrl && <View style={s.wide}><Photo path={job.photoUrl} alt={t("Photo sent with the report")} /></View>}
            <View style={s.box}><Field label={t("What should people know?")} multiline maxLength={500} value={text} onChangeText={setText} placeholder={t("For example: a new truck comes at 6 pm")} style={{ minHeight: 128 }} /></View>
          </>
        ) : (
          <>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={[s.tile, { backgroundColor: tint(BLUE, 0.24) }]}>
                {job.photoUrl ? <Photo path={job.photoUrl} alt={t("Before")} /> : <Txt size={16} weight={500} center>{t("Sent without a photo")}</Txt>}
                <Label>{t("Before")}</Label>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={t("Add a photo of the repair")} onPress={() => pick("camera")} style={[s.tile, !photo && s.empty]}>
                {doing === "photo" ? <Spinner size={34} color={BLUE} /> : photo ? <><Image source={photo} contentFit="cover" transition={200} style={StyleSheet.absoluteFill} /><Label>{t("After")}</Label></> : (
                  <>
                    <Dot icon="camera" size={60} icon2={26} back={BLUE} color={C.white} />
                    <Txt size={16} weight={500} center>{t("Add a photo of the repair")}</Txt>
                  </>
                )}
              </Pressable>
            </View>
            <TextButton onPress={() => pick("gallery")}>{t("Choose from the gallery")}</TextButton>
          </>
        )}
        {lat !== null && lng !== null && (
          <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`)} style={s.directions}>
            <Txt weight={500}>{t("Directions")}</Txt>
            <Dot icon="directions" />
          </Pressable>
        )}
        <View style={{ marginTop: "auto", paddingTop: 16, gap: 10 }}>
          <ErrorText>{error}</ErrorText>
          <Button kind="soft" onPress={() => router.push({ pathname: "/stuck/[id]", params: { id: job.id } })}>{t(answer ? "I can't answer this now" : "I can't fix this now")}</Button>
          <Button icon={!answer && photo ? "check" : undefined} busy={doing === "finish"} disabled={busy || (answer ? !text.trim() : !photo)} onPress={finish}>{t(answer ? "Send the answer" : "Mark as fixed")}</Button>
        </View>
      </View>
    </JobFrame>
  );
}
const Label = ({ children }: { children: string }) => <View style={{ position: "absolute", top: 10, left: 10 }}><Tag tone="white">{children}</Tag></View>;

const s = StyleSheet.create({
  tile: { flex: 1, height: 300, borderRadius: 28, overflow: "hidden", alignItems: "center", justifyContent: "center", gap: 14, padding: 14 },
  empty: { borderWidth: 1.5, borderStyle: "dashed", borderColor: C.dash, backgroundColor: C.white },
  wide: { height: 300, borderRadius: 28, overflow: "hidden", backgroundColor: C.off },
  box: { borderRadius: 28, backgroundColor: C.white, paddingHorizontal: 12, paddingTop: 18, paddingBottom: 12 },
  directions: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderRadius: 26, backgroundColor: C.white, paddingVertical: 10, paddingRight: 10, paddingLeft: 20 },
});
