import { router } from "expo-router";
import { useState } from "react";
import { CodeBoxes } from "@/components/CodeBoxes";
import { AuthScreen, Button, C, ErrorText, Field, Txt } from "@/components/ui";
import { api } from "@/lib/api";
import { goBack } from "@/lib/go-back";
import { useT } from "@/lib/i18n";
import { useAction } from "@/lib/use-action";

export default function Forgot() {
  const t = useT();
  const [email, setEmail] = useState("");
  const [id, setId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const { busy, doing, error, run } = useAction();
  const send = () => run(async () => (setId((await api<{ id: string }>("POST", "/auth/forgot", { email })).id), setCode("")), "send");
  const save = () =>
    run(async () => {
      await api("POST", "/auth/reset", { id, code, password });
      router.dismissTo({ pathname: "/sign-in", params: { reset: "1" } });
    }, "save");
  if (id) {
    return (
      <AuthScreen title={t("Check your email")} text={t("We sent a 6-digit code to {email}.", { email: email.trim() })} onBack={() => setId(null)}
        foot={
          <>
            <Button busy={doing === "save"} disabled={busy || code.length < 6 || !password} onPress={save}>{t("Save new password")}</Button>
            <Button kind="soft" busy={doing === "send"} disabled={busy} onPress={send}>{t("Send a new code")}</Button>
          </>
        }>
        <CodeBoxes value={code} onChange={setCode} />
        <Txt size={15} color={C.muted}>{t("The code works for 10 minutes.")}</Txt>
        <Field label={t("New password")} secret value={password} onChangeText={setPassword} placeholder={t("At least 10 characters")} autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
        <ErrorText>{error}</ErrorText>
      </AuthScreen>
    );
  }
  return (
    <AuthScreen title={t("Reset your password")} text={t("Enter your email and we will send you a code.")} onBack={() => goBack("/sign-in")} foot={
      <>
        <Button busy={busy} disabled={!email.trim()} onPress={send}>{t("Send the code")}</Button>
        <Button kind="soft" onPress={() => goBack("/sign-in")}>{t("Back to sign in")}</Button>
      </>
    }>
      <Field label={t("Email")} value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" onSubmitEditing={send} />
      <ErrorText>{error}</ErrorText>
    </AuthScreen>
  );
}
