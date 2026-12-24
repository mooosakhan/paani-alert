import type { Me } from "@paani/shared";
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";
import { api, dropTokens, hasSession, keepTokens, loginEra, onSignedOut, signOutServer } from "./api";
import { drop, load, save } from "./cache";
import { forgetPush } from "./push";

type Tokens = { accessToken: string; refreshToken?: string };
type Session = {
  me: Me | null;
  ready: boolean;
  enter: (answer: Me & Tokens) => Promise<void>;
  reload: () => Promise<void>;
  signOut: () => Promise<void>;
};
const Context = createContext<Session | null>(null);
export const useSession = () => use(Context)!;

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);

  const clear = useCallback(async () => {
    setMe(null);
    await dropTokens();
    await Promise.all([drop("me"), drop("jobs")]); // queue rehti hai: us ki photo zaya na ho
  }, []);
  const reload = useCallback(async () => {
    const at = loginEra();
    const now = await api<Me>("GET", "/auth/me");
    if (loginEra() !== at) return; // is dauran sign out ho gaya
    setMe(now);
    await save("me", now);
  }, []);

  useEffect(() => {
    onSignedOut(() => void clear());
    void (async () => {
      if (await hasSession()) {
        setMe(await load<Me>("me")); // internet na ho to bhi app khule
        reload().catch(() => {});
      }
      setReady(true);
    })();
  }, [clear, reload]);

  const enter = useCallback(async ({ accessToken, refreshToken, ...who }: Me & Tokens) => {
    await keepTokens({ accessToken, refreshToken });
    await save("me", who);
    setMe(who);
  }, []);
  const signOut = useCallback(async () => {
    // Internet slow ho to bhi banda foran bahar: server ko batana peeche chalta rehta hai
    await Promise.race([signOutServer(forgetPush).catch(() => {}), new Promise((done) => setTimeout(done, 2500))]);
    await clear();
  }, [clear]);

  return <Context value={{ me, ready, enter, reload, signOut }}>{children}</Context>;
}
