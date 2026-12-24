import type { AssetPage } from "@paani/shared";
import { CameraView, useCameraPermissions } from "expo-camera";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import { AppState, Linking, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { Rise, Spinner } from "@/components/motion";
import { BLUE, Button, C, Dot, Round, Sheet, Title, Txt } from "@/components/ui";
import { api, ApiError, canRetry } from "@/lib/api";
import { goBack } from "@/lib/go-back";
import { useT } from "@/lib/i18n";
import { readPath, readPlate } from "@/lib/saved";
import { WEB_URL } from "@/lib/config";

export default function Scan() {
  const t = useT();
  const { top } = useSafeAreaInsets();
  const [permission, request, refresh] = useCameraPermissions();
  const [blocked, setBlocked] = useState(false);
  const asked = useRef(false);
  const [message, setMessage] = useState("");
  const [plate, setPlate] = useState<{ path: string; name: string } | null>(null);
  const busy = useRef(false);
  const [looking, setLooking] = useState(false); // plate mil gayi, naam aa raha hai

  const open = (path: string) => router.replace({ pathname: "/page", params: { path } });
  const found = async ({ data }: { data: string }) => {
    if (busy.current) return; // camera aik hi code ko bar bar bhejta hai
    busy.current = true;
    try {
      const path = readPlate(data);
      const at = path && readPath(WEB_URL + path);
      if (!path || !at) return setMessage(t("This is not a Paani Alert plate."));
      if (at.page !== "p") return open(path);
      setLooking(true);
      const { asset } = await api<AssetPage>("GET", `/public/orgs/${at.slug}/assets/${encodeURIComponent(at.id)}`);
      setPlate({ path, name: asset.name });
    } catch (e) {
      setMessage(e instanceof ApiError && canRetry(e) ? e.message : t("This is not a Paani Alert plate."));
    } finally {
      setLooking(false);
    }
  };
  const again = () => {
    busy.current = false;
    setMessage("");
  };
  const denied = permission && !permission.granted;
  // Hamesha pehle phone se poochte hain. canAskAgain poochne se pehle bharose ka nahi: Android par "Only this time"
  // khatam hone ke baad woh false hota hai, halanke phone dobara pooch leta hai. Settings sirf jab phone waqai na pooche.
  const ask = async () => {
    const answer = await request().catch(() => null);
    setBlocked(!!answer && !answer.granted && !answer.canAskAgain);
  };
  useEffect(() => {
    if (!denied || asked.current) return;
    asked.current = true;
    void ask();
  });
  // Settings se wapas aane par camera khud chal pare
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => state === "active" && void refresh().catch(() => {}));
    return () => sub.remove();
  }, [refresh]);
  return (
    <View style={{ flex: 1, backgroundColor: C.night }}>
      <StatusBar style="light" />
      {permission?.granted && <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={found} />}
      <View style={{ paddingTop: top + 16, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Round icon="close" label={t("Close")} onPress={() => goBack("/home")} />
        <View style={{ height: 48, borderRadius: 24, paddingHorizontal: 22, backgroundColor: C.white, justifyContent: "center" }}><Txt size={16} weight={500}>{t("Scan the plate")}</Txt></View>
        <View style={{ width: 48 }} />
      </View>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        {permission?.granted && (
          <Svg width={248} height={248} viewBox="0 0 248 248" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round">
            <Path d="M3 48V31A28 28 0 0 1 31 3h17M200 3h17a28 28 0 0 1 28 28v17M245 200v17a28 28 0 0 1-28 28h-17M48 245H31A28 28 0 0 1 3 217v-17" />
          </Svg>
        )}
      </View>
      <Sheet style={{ paddingTop: 24, gap: 20 }}>
        {looking ? (
          <View accessible accessibilityRole="progressbar" accessibilityLabel={t("Loading...")} style={{ flexDirection: "row", alignItems: "center", gap: 14, minHeight: 58, paddingHorizontal: 6, paddingBottom: 8 }}>
            <Spinner size={28} color={BLUE} />
            <Title size={24}>{t("Loading...")}</Title>
          </View>
        ) : plate ? (
          <Rise style={{ gap: 20 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={{ flex: 1, paddingLeft: 6 }}>
                <Title size={28}>{plate.name}</Title>
                <Txt size={15} color={C.muted} style={{ marginTop: 5 }}>{t("Found. No login, no download.")}</Txt>
              </View>
              <Dot icon="check" icon2={24} stroke={2} />
            </View>
            <Button onPress={() => open(plate.path)}>{t("Continue")}</Button>
          </Rise>
        ) : (
          <>
            <Title size={24} accessibilityLiveRegion="polite" style={{ paddingHorizontal: 6, paddingBottom: message || denied ? 0 : 8 }}>
              {message || t(denied ? "Allow the camera to scan the plate." : "Point the camera at the QR code.")}
            </Title>
            {!message && denied && blocked && <Txt size={15} color={C.muted} style={{ paddingHorizontal: 6 }}>{t("Your phone has blocked it. In settings, open Permissions and turn on Camera.")}</Txt>}
            {message ? <Button onPress={again}>{t("Scan again")}</Button> : denied && (
              <Button onPress={() => void (blocked ? Linking.openSettings() : ask())}>{t(blocked ? "Open settings" : "Allow camera")}</Button>
            )}
          </>
        )}
      </Sheet>
    </View>
  );
}
