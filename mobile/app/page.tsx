import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { C } from "@/components/ui";
import { WebPage } from "@/components/WebPage";
import { goBack } from "@/lib/go-back";
import { readPath, remember } from "@/lib/saved";
import { WEB_URL } from "@/lib/config";

// Report bhejna, tracking aur naya plant mangna: website ke wahi safhe. Wapas jane ka button safhe ka apna hai.
export default function Page() {
  const { top, bottom } = useSafeAreaInsets();
  const { path } = useLocalSearchParams<{ path: string }>();
  // Address app ke bahar se bhi aa sakta hai (paanialert://), is liye sirf jane pehchane safhe
  const ok = !!readPath(WEB_URL + (path ?? ""));
  useEffect(() => void (!ok && router.replace("/home")), [ok]);

  const onPath = (url: string) => {
    const at = readPath(url);
    if (!at) return false;
    if ((at.page === "t" || at.page === "r") && at.id) void remember({ kind: at.page, token: at.id, slug: at.slug });
    if (at.page === "my-reports") router.dismissTo("/reports");
    else if (at.page === "ask") router.replace({ pathname: "/ask/[slug]", params: { slug: at.slug } });
    else if (at.page === "login" || at.page === "join") router.push("/sign-in");
    else if (at.page === "" || at.page === "map") router.dismissTo("/home");
    else return false;
    return true;
  };
  return (
    <View style={{ flex: 1, paddingTop: top, paddingBottom: bottom, backgroundColor: C.page }}>
      {ok && <WebPage path={path} onPath={onPath} onBack={() => goBack("/home")} />}
    </View>
  );
}
