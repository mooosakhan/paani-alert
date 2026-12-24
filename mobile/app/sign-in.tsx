import type { Me } from "@paani/shared";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { AuthScreen, Button, C, ErrorText, Field, Note, TextButton, Txt } from "@/components/ui";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { goBack } from "@/lib/go-back";
import { useAction } from "@/lib/use-action";

export default function SignIn() {
  const t = useT();
  const { enter } = useSession();
  const { reset } = useLocalSearchParams<{ reset?: string }>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { busy, error, run } = useAction();
  const send = () =>
    run(async () => {
      await enter(await api<Me & { accessToken: string }>("POST", "/auth/login", { email, password }));
      router.dismissTo("/");
    });
  return (
    <AuthScreen title={t("Welcome back")} text={t("For technicians.")} onBack={() => goBack()} foot={
      <>
        <Txt size={14} color={C.muted} center>{t("Only want to report a tap?")}</Txt>
        <Button kind="soft" onPress={() => router.dismissTo("/home")}>{t("Report without signing in")}</Button>
      </>
    }>
      {reset && !error && <Note tone="fixed">{t("Your new password is ready. Sign in with it.")}</Note>}
      <Field label={t("Email")} value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" />
      <Field label={t("Password")} secret value={password} onChangeText={setPassword} placeholder={t("Your password")} autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" onSubmitEditing={send} />
      <View style={{ alignItems: "flex-end", marginVertical: -10 }}><TextButton onPress={() => router.push("/forgot")}>{t("Forgot password?")}</TextButton></View>
      <ErrorText>{error}</ErrorText>
      <Button busy={busy} disabled={!email.trim() || !password} onPress={send}>{t(busy ? "Signing in..." : "Sign in")}</Button>
      <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center" }}>
        <Txt size={15} color={C.muted}>{t("New technician?")}</Txt>
        <TextButton underline onPress={() => router.push("/sign-up")}>{t("Create an account")}</TextButton>
      </View>
    </AuthScreen>
  );
}
