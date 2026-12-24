import { router } from "expo-router";
import { useRef, useState } from "react";
import { Alert, Linking, Platform, View } from "react-native";
import { WebView } from "react-native-webview";
import { WEB_URL } from "@/lib/config";
import { useT } from "@/lib/i18n";
import { locate, LocationBlocked } from "@/lib/locate";
import { CameraBlocked, takePhotoData } from "@/lib/take-photo";
import { Button, C, Title, Txt } from "./ui";

type Props = { path: string; onPath: (url: string) => boolean; onBack?: () => void };

// Neeche wali patti app ki apni hai, is liye website wali chhupa dete hain. Safhe ka "Back" button app ko batata hai:
// pehla safha ho to pichli screen (maslan My reports), warna safhe ke andar hi peeche.
// "Take a photo" bhi app ka camera kholta hai: Android par WebView ijazat nahi maangta, chup chaap kuch nahi karta.
// Location bhi app se: WebView http address par bina pooche mana kar deta hai.
const INSIDE_APP = `(function () {
  if (window.__paani) return true;
  window.__paani = 1;
  var css = document.createElement("style");
  css.textContent = 'nav[aria-label="Main"]{display:none!important}';
  document.head.appendChild(css);
  var photoInput = null;
  window.addEventListener("click", function (e) {
    var input = e.target.closest && e.target.closest("input[type=file][capture]");
    if (!input) return;
    e.preventDefault();
    photoInput = input;
    window.ReactNativeWebView.postMessage("photo");
  }, true);
  window.__paaniPhoto = function (base64) {
    var input = photoInput && photoInput.isConnected ? photoInput : document.querySelector("input[type=file][capture]");
    if (!input) return;
    var raw = atob(base64), bytes = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    var files = new DataTransfer();
    files.items.add(new File([bytes], "photo.jpg", { type: "image/jpeg" }));
    input.files = files.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  };
  var asking = [];
  Object.defineProperty(navigator, "geolocation", { configurable: true, value: {
    getCurrentPosition: function (ok, no) {
      asking.push([ok, no]);
      if (asking.length === 1) window.ReactNativeWebView.postMessage("location");
    },
    watchPosition: function () { return 0; },
    clearWatch: function () {}
  } });
  window.__paaniPlace = function (coords, code) {
    var all = asking;
    asking = [];
    all.forEach(function (a) {
      if (coords) a[0]({ coords: coords, timestamp: Date.now() });
      else if (a[1]) a[1]({ code: code, message: "", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 });
    });
  };
  window.addEventListener("click", function (e) {
    var link = e.target.closest && e.target.closest('a[aria-label^="Back"]');
    if (!link) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    window.ReactNativeWebView.postMessage("back");
  }, true);
})(); true;`;

// Report, tracking aur map ke safhe wahi hain jo QR scan par browser mein khulte hain, taake dono jagah hamesha aik jaise rahen.
// onPath: true ho to app ne khud sambhal liya (maslan login), safha andar na khule.
export function WebPage({ path, onPath, onBack }: Props) {
  const t = useT();
  const view = useRef<WebView<object>>(null);
  const canGoBack = useRef(false);
  const [failed, setFailed] = useState(false);
  const shooting = useRef(false);
  const photo = async (from: "camera" | "gallery") => {
    if (shooting.current) return;
    shooting.current = true;
    try {
      const data = await takePhotoData(from);
      if (data) view.current?.injectJavaScript(`window.__paaniPhoto && window.__paaniPhoto("${data}"); true;`);
    } catch (e) {
      if (!(e instanceof CameraBlocked)) return Alert.alert(t("The photo did not open. Try again."));
      Alert.alert(t("Allow the camera to take a photo."), undefined, [
        { text: t("Not now"), style: "cancel" },
        { text: t("Choose from the gallery"), onPress: () => void photo("gallery") },
        { text: t("Open settings"), onPress: () => void Linking.openSettings() },
      ]);
    } finally {
      shooting.current = false;
    }
  };
  const location = async () => {
    const answer = (coords: { latitude: number; longitude: number; accuracy: number | null } | null, code = 0) =>
      view.current?.injectJavaScript(`window.__paaniPlace && window.__paaniPlace(${JSON.stringify(coords)}, ${code}); true;`);
    try {
      const at = await locate();
      if (at) answer({ latitude: at.latitude, longitude: at.longitude, accuracy: at.accuracy });
      else answer(null, 1);
    } catch (e) {
      const blocked = e instanceof LocationBlocked;
      answer(null, blocked ? 1 : 2);
      if (!blocked) return;
      Alert.alert(t("Allow your location to see the closest taps on the map."), undefined, [
        { text: t("Not now"), style: "cancel" },
        { text: t("Open settings"), onPress: () => void Linking.openSettings() },
      ]);
    }
  };
  if (failed) {
    return (
      <View style={{ flex: 1, justifyContent: "center", padding: 16, gap: 10 }}>
        <Title size={34} style={{ paddingHorizontal: 6 }}>{t("This page did not load")}</Title>
        <Txt size={16} color={C.muted} style={{ paddingHorizontal: 6, marginBottom: 14 }}>{t("Check your internet and try again.")}</Txt>
        <Button onPress={() => setFailed(false)}>{t("Try again")}</Button>
        {onBack && <Button kind="soft" onPress={onBack}>{t("Back")}</Button>}
      </View>
    );
  }
  const inside = (url: string) => url === "about:blank" || url.startsWith("blob:") || url === WEB_URL || url.startsWith(`${WEB_URL}/`);
  return (
    <WebView<object>
      ref={view}
      source={{ uri: WEB_URL + path }}
      style={{ flex: 1, backgroundColor: C.page }}
      startInLoadingState
      renderLoading={() => <View style={{ position: "absolute", inset: 0, padding: 24, backgroundColor: C.page }}><Txt color={C.muted}>{t("Loading...")}</Txt></View>}
      onError={() => setFailed(true)}
      injectedJavaScript={INSIDE_APP}
      onMessage={({ nativeEvent }) => {
        if (!inside(nativeEvent.url)) return;
        if (nativeEvent.data === "photo") return void photo("camera");
        if (nativeEvent.data === "profile") return router.push("/profile");
        if (nativeEvent.data === "location") return void location();
        if (nativeEvent.data !== "back") return;
        if (canGoBack.current || !onBack) view.current?.goBack();
        else onBack();
      }}
      geolocationEnabled
      allowsBackForwardNavigationGestures
      allowsInlineMediaPlayback
      setSupportMultipleWindows={false}
      originWhitelist={["https://*", "http://*", "about:*", "blob:*"]}
      onShouldStartLoadWithRequest={({ url, isTopFrame }) => {
        if (isTopFrame === false && Platform.OS === "ios") return true;
        if (!inside(url)) {
          void Linking.openURL(url).catch(() => {}); // WhatsApp, Google Maps, phone
          return false;
        }
        return !onPath(url);
      }}
      // Next.js safhe badalte waqt poora load nahi hota, is liye address yahan se bhi dekhte hain
      onNavigationStateChange={({ url, canGoBack: more }) => {
        canGoBack.current = more;
        if (inside(url) && onPath(url)) view.current?.goBack();
      }}
    />
  );
}
