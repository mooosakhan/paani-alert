import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { FieldBones, Retry } from "@/components/Loader";
import { AuthScreen, Button, C, Chip, ErrorText, Field, Label, TextButton, Txt } from "@/components/ui";
import { api } from "@/lib/api";
import { goBack } from "@/lib/go-back";
import { useT } from "@/lib/i18n";
import { usePlace } from "@/lib/place";
import { useAction } from "@/lib/use-action";

export default function SignUp() {
  const t = useT();
  const { orgs, place, error: offline, reload } = usePlace();
  const open = orgs?.filter((o) => o.features.includes("techSignup") && o.areas.length > 0);
  const [slug, setSlug] = useState<string | null>(null);
  const org = open?.find((o) => o.slug === slug) ?? open?.find((o) => o.slug === place?.slug) ?? (open?.length === 1 ? open[0] : undefined);
  const [fullName, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [areaKeys, setAreas] = useState<string[]>([]);
  const { busy, error, run } = useAction();
  const send = () =>
    run(async () => {
      if (!org) return;
      if (areaKeys.length === 0) throw new Error(t("Choose the area you cover."));
      const { id } = await api<{ id: string }>("POST", "/auth/signup", { orgSlug: org.slug, fullName, email, password, areaKeys });
      router.push({ pathname: "/code", params: { id, email: email.trim() } });
    });
  return (
    <AuthScreen title={t("Join the repair team")} text={t("Your manager will confirm you first.")} onBack={() => goBack("/sign-in")} foot={
      <>
        <ErrorText>{error}</ErrorText>
        <Button busy={busy} disabled={!org || !fullName.trim() || !email.trim() || !password} onPress={send}>{t("Create account")}</Button>
        <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center" }}>
          <Txt size={15} color={C.muted}>{t("Already joined?")}</Txt>
          <TextButton underline onPress={() => goBack("/sign-in")}>{t("Sign in")}</TextButton>
        </View>
      </>
    }>
      {!orgs && offline && <Retry error={offline} reload={reload} />}
      {open?.length === 0 && <ErrorText>{t("No organization takes signups right now. Ask your manager for an invite.")}</ErrorText>}
      <Field label={t("Full name")} value={fullName} onChangeText={setName} placeholder={t("Your name")} autoComplete="name" maxLength={80} />
      <Field label={t("Email")} value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
      <Field label={t("Password")} secret value={password} onChangeText={setPassword} placeholder={t("At least 10 characters")} autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
      {!orgs && !offline && <FieldBones count={1} />}
      {(open?.length ?? 0) > 1 && (
        <Pick label={t("Organization")}>{open!.map((o) => <Chip key={o.slug} on={o.slug === org?.slug} onPress={() => (setSlug(o.slug), setAreas([]))}>{o.name}</Chip>)}</Pick>
      )}
      {org && (
        <Pick label={t("Areas you cover")}>
          {org.areas.map((a) => <Chip key={a.key} on={areaKeys.includes(a.key)} onPress={() => setAreas(areaKeys.includes(a.key) ? areaKeys.filter((k) => k !== a.key) : [...areaKeys, a.key])}>{a.name}</Chip>)}
        </Pick>
      )}
    </AuthScreen>
  );
}
const Pick = ({ label, children }: { label: string; children: ReactNode }) => (
  <View style={{ gap: 9 }}><Label>{label}</Label><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{children}</View></View>
);
