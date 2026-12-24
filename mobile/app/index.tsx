import { Redirect } from "expo-router";
import { useLang } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { staffHome } from "@/lib/staff-home";

// App kahan se khule: zaban, phir login ke hisab se. Logout par bhi yahin wapas aate hain.
export default function Start() {
  const { lang } = useLang();
  const { me } = useSession();
  if (!lang) return <Redirect href="/language" />;
  if (!me) return <Redirect href="/home" />;
  return <Redirect href={staffHome(me)} />;
}
