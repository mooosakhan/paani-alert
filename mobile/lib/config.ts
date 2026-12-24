import Constants from "expo-constants";
import { Platform } from "react-native";

// Phone par "localhost" khud phone hota hai, is liye development mein computer ka address Expo se lete hain.
function devUrl() {
  if (Platform.OS === "web") return "http://localhost:3000";
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  return `http://${host ?? "localhost"}:3000`;
}
export const WEB_URL = (process.env.EXPO_PUBLIC_WEB_URL || devUrl()).replace(/\/$/, "");
