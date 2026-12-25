import Constants from "expo-constants";
import { Platform } from "react-native";

// Phone par "localhost" khud phone hota hai, is liye development mein computer ka address Expo se lete hain.
function devUrl() {
  if (Platform.OS === "web") return "http://localhost:3000";
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  return `http://${host ?? "localhost"}:3000`;
}
// Live website aur API (AWS). Domain badle to yahan bhi badlo, phir naya APK banao.
const LIVE_URL = "https://pani.moosakhan.tech";
export const WEB_URL = (process.env.EXPO_PUBLIC_WEB_URL || (__DEV__ ? devUrl() : LIVE_URL)).replace(/\/$/, "");
