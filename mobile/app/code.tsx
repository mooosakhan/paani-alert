import type { Me } from "@paani/shared";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { CodeBoxes } from "@/components/CodeBoxes";
import { AuthScreen, Button, C, ErrorText, Txt } from "@/components/ui";
import { api } from "@/lib/api";
import { goBack } from "@/lib/go-back";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useAction } from "@/lib/use-action";

export default function Code() {
  const t = useT();
  const { enter } = useSession();
  const { id, email } = useLocalSearchParams<{ id: string; email: string }>();
  const [code, setCode] = useState("");
  const { busy, error, run } = useAction();
  const send = () =>
    run(async () => {
      await enter(await api<Me & { accessToken: string }>("POST", "/auth/verify-email", { id, code }));
      router.dismissTo("/");
    });
  return (
    <AuthScreen title={t("Check your email")} text={t("We sent a 6-digit code to {email}.", { email: email ?? "" })} onBack={() => goBack("/sign-in")}
      foot={
        <>
          <Button busy={busy} disabled={code.length < 6} onPress={send}>{t("Confirm")}</Button>
          {/* Peeche ka form bhara hua rehta hai: wahan se dobara bhejo */}
          <Button kind="soft" onPress={() => goBack("/sign-in")}>{t("Send a new code")}</Button>
        </>
      }>
      <CodeBoxes value={code} onChange={setCode} />
      <Txt size={15} color={C.muted}>{t("The code works for 10 minutes.")}</Txt>
      <ErrorText>{error}</ErrorText>
    </AuthScreen>
  );
}
