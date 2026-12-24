import type { TechHome } from "@paani/shared";
import * as Network from "expo-network";
import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { api } from "./api";
import { load, save } from "./cache";
import { registerPush } from "./push";
import { sendQueue } from "./queue";
import { useSession } from "./session";

const EVERY = 20_000;
type Kept = TechHome & { skew: number }; // skew: server ka waqt minus phone ka waqt, taake internet ke baghair bhi countdown sahi chale
type Jobs = { data: Kept | null; stale: boolean; error: string | null; reload: () => Promise<void>; owner: string };
const Context = createContext<Jobs | null>(null);
export const useJobs = () => use(Context)!;

export function JobsProvider({ children }: { children: ReactNode }) {
  const { me } = useSession();
  const owner = me?.role === "technician" && me.status === "active" ? `${me.org?.slug}:${me.user.email}` : "";
  const [data, setData] = useState<Kept | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(owner);
  if (now !== owner) {
    // Banda badal gaya: pehle wale ke kaam nazar na aayen
    setNow(owner);
    setData(null);
    setError(null);
  }
  const live = useRef(owner);
  useEffect(() => void (live.current = owner), [owner]);

  const reload = useCallback(async () => {
    if (!owner) return;
    await sendQueue(owner);
    try {
      const home = await api<TechHome>("GET", "/tech/jobs");
      if (live.current !== owner) return;
      const kept = { ...home, skew: Date.parse(home.now) - Date.now() };
      setData(kept);
      setError(null);
      await save("jobs", { owner, kept });
    } catch (e) {
      if (live.current === owner) setError((e as Error).message);
    }
  }, [owner]);

  useEffect(() => {
    if (!owner) return;
    void load<{ owner: string; kept: Kept }>("jobs").then((old) => {
      if (old?.owner === owner && live.current === owner) setData((d) => d ?? old.kept);
    });
    void reload();
    void registerPush();
    const timer = setInterval(() => AppState.currentState === "active" && void reload(), EVERY);
    const app = AppState.addEventListener("change", (state) => state === "active" && void reload());
    const net = Network.addNetworkStateListener((n) => n.isConnected && void reload());
    return () => {
      clearInterval(timer);
      app.remove();
      net.remove();
    };
  }, [owner, reload]);

  return <Context value={{ data, stale: !!data && !!error, error, reload, owner }}>{children}</Context>;
}
