import { textOn, type FILLED_ICONS } from "@paani/shared";
import { router, type Href } from "expo-router";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { hasMap, staffHome } from "@/lib/staff-home";
import { C, FilledIcon, Icon, Txt, useBrand } from "./ui";

const shadow = "0 10px 30px rgba(16,20,24,.13)";
// Home button wali lakeer ke upar, magar itna upar nahi ke khali jagah bane. Map ka safha bhi isi se apni jagah rakhta hai.
export const useFoot = () => Math.max(0, useSafeAreaInsets().bottom - 8);

// Neeche tairti hui patti: website ki BottomBar jaisi magar chhoti. Map ka card (web PublicMap, AppPinCard) isi ke upar baithta hai.
// Aam banda: Map, Ask, My reports aur scan. Staff: Jobs, Map, Profile, report karne ki koi cheez nahi.
type Tab = "map" | "ask" | "reports" | "jobs" | "profile";
type Item = [Tab, string, Href, keyof typeof FILLED_ICONS];
export function TabBar({ on }: { on: Tab }) {
  const foot = useFoot();
  const brand = useBrand();
  const t = useT();
  const { me } = useSession();
  const map: Item = ["map", "Map", "/home", "mapFill"];
  const tabs: Item[] = me
    ? [["jobs", me.role === "technician" ? "Jobs" : "Home", staffHome(me), "listFill"], ...(hasMap(me) ? [map] : []), ["profile", "Profile", "/profile", "personFill"]]
    : [map, ["ask", "Ask", "/ask", "dropFill"], ["reports", "My reports", "/reports", "listFill"]];
  return (
    <View style={{ position: "absolute", left: 14, right: 14, bottom: foot + 10, flexDirection: "row", gap: 8 }}>
      <View accessibilityRole="tablist" style={{ flex: 1, flexDirection: "row", height: 50, borderRadius: 25, padding: 5, backgroundColor: C.white, boxShadow: shadow }}>
        {tabs.map(([key, text, href, icon]) => {
          const color = on === key ? C.white : C.muted;
          return (
            <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: on === key }} onPress={() => on !== key && router.replace(href)} hitSlop={{ top: 6, bottom: 6 }}
              style={{ flexGrow: 1, paddingHorizontal: 9, height: 40, borderRadius: 20, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: on === key ? C.night : C.white }}>
              <FilledIcon name={icon} size={18} color={color} />
              <Txt size={14} weight={500} color={color} numberOfLines={1}>{t(text)}</Txt>
            </Pressable>
          );
        })}
      </View>
      {!me && (
        <Pressable accessibilityRole="button" accessibilityLabel={t("Scan a code")} onPress={() => router.push("/scan")}
          style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: brand, alignItems: "center", justifyContent: "center", boxShadow: shadow }}>
          <Icon name="scan" color={textOn(brand)} size={22} stroke={1.6} />
        </Pressable>
      )}
    </View>
  );
}
