import { DMSans_400Regular } from "@expo-google-fonts/dm-sans/400Regular";
import { DMSans_500Medium } from "@expo-google-fonts/dm-sans/500Medium";
import { DMSans_600SemiBold } from "@expo-google-fonts/dm-sans/600SemiBold";
import { useFonts } from "expo-font";
import * as Notifications from "expo-notifications";
import { router, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { BLUE, BrandProvider, C, Splash } from "@/components/ui";
import { LangProvider, useLang } from "@/lib/i18n";
import { JobsProvider } from "@/lib/jobs";
import { PlaceProvider, usePlace } from "@/lib/place";
import { SessionProvider, useSession } from "@/lib/session";

void SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const [fonts, fontError] = useFonts({ DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold });
  return (
    <SafeAreaProvider>
      <LangProvider>
        <SessionProvider>
          <PlaceProvider>
            <JobsProvider>{(fonts || fontError) && <Screens />}</JobsProvider>
          </PlaceProvider>
        </SessionProvider>
      </LangProvider>
    </SafeAreaProvider>
  );
}

function Screens() {
  const { me, ready } = useSession();
  const { ready: langReady } = useLang();
  const { place } = usePlace();
  const all = ready && langReady;
  const working = me?.role === "technician" && me.status === "active";
  // Font aate hi hamari apni splash (badal aur logo), phir login aur zaban parh kar asal screen
  useEffect(() => void SplashScreen.hide(), []);
  if (!all) return <Splash />;
  return (
    <BrandProvider color={(me ? me.org?.brandColor : place?.brandColor) ?? BLUE}>
      <StatusBar style="dark" />
      {Platform.OS !== "web" && working && <OpenFromPush />}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.page } }}>
        <Stack.Screen name="index" options={{ animation: "none" }} />
        <Stack.Screen name="home" options={{ animation: "none" }} />
        {/* Report karne wali screens aam bande ki hain. Staff ke login par yeh band rehti hain. */}
        <Stack.Protected guard={!me}>
          <Stack.Screen name="ask/index" options={{ animation: "none" }} />
          <Stack.Screen name="ask/[slug]" />
          <Stack.Screen name="reports" options={{ animation: "none" }} />
          <Stack.Screen name="scan" />
          <Stack.Screen name="page" />
        </Stack.Protected>
        <Stack.Screen name="profile" options={{ animation: me ? "none" : "default" }} />
        <Stack.Screen name="jobs" options={{ animation: "none" }} />
      </Stack>
    </BrandProvider>
  );
}

// "New job" ki khabar dabao to wahi kaam khule
function OpenFromPush() {
  const last = Notifications.useLastNotificationResponse();
  const id = last?.notification.request.content.data?.jobId;
  useEffect(() => {
    if (typeof id !== "string" || !/^[a-f0-9]{24}$/.test(id)) return;
    router.push({ pathname: "/job/[id]", params: { id } });
    Notifications.clearLastNotificationResponse();
  }, [id]);
  return null;
}
