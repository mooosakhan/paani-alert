import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { api } from "./api";

const usable = Platform.OS !== "web" && Device.isDevice;

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

export async function askNotifications() {
  if (!usable) return false;
  if (Platform.OS === "android") await Notifications.setNotificationChannelAsync("default", { name: "Jobs", importance: Notifications.AndroidImportance.HIGH });
  return (await Notifications.requestPermissionsAsync()).granted;
}

let mine: string | null = null;
// Push ke liye EAS project chahiye (npx eas init). Na ho to app chalti rehti hai, bas khabar nahi aati.
export async function registerPush() {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  if (!projectId || !(await askNotifications())) return;
  try {
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    await api("POST", "/tech/push-devices", { token: data });
    mine = data;
  } catch (error) {
    console.warn("push not registered", error);
  }
}
export async function forgetPush() {
  if (mine) await api("DELETE", "/tech/push-devices", { token: mine }).catch(() => {});
  mine = null;
}
