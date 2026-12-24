"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Me } from "@paani/shared";
import { send, SendError } from "./client";

// Login wale safhon ki API. Token httpOnly cookie mein hai, yahan kabhi nahi aata.
// x-paani: doosri website cookie wali request bhej sakti hai, magar yeh header nahi laga sakti.
const OWN = { "x-paani": "1" };

let refreshing: Promise<void> | null = null; // kai requests aik sath 401 paayein to refresh aik hi dafa
const refresh = () => (refreshing ??= send<void>("/auth/refresh", "POST", {}, OWN).finally(() => (refreshing = null)));

export async function staffApi<T = void>(path: string, method: "GET" | "POST" | "PATCH" | "DELETE" = "GET", body?: object | FormData): Promise<T> {
  try {
    return await send<T>(path, method, body, OWN);
  } catch (error) {
    if (!(error instanceof SendError) || error.code !== "signed_out") throw error;
    await refresh();
    return send<T>(path, method, body, OWN);
  }
}

const cache = new Map<string, unknown>(); // doosre safhe se wapas aane par foran purana data dikhe
export const forgetAll = () => cache.clear();

// path null: abhi mat poocho. pollMs: itni der mein khud taza.
export function useApi<T>(path: string | null, pollMs = 0) {
  const [state, setState] = useState<{ path: string | null; data?: T; error?: SendError }>({ path });
  const turn = useRef(0);

  const reload = useCallback(async () => {
    if (!path) return;
    const mine = ++turn.current; // purana jawab der se aaye to naye par na chhape
    try {
      const data = await staffApi<T>(path);
      if (mine !== turn.current) return;
      cache.set(path, data);
      setState({ path, data });
    } catch (e) {
      if (mine !== turn.current) return;
      const error = e instanceof SendError ? e : new SendError("Something went wrong. Please reload the page.", "server");
      setState((s) => ({ path, data: s.path === path ? s.data : undefined, error }));
    }
  }, [path]);

  useEffect(() => {
    const go = () => void (!document.hidden && reload());
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state sirf jawab aane ke baad badalti hai
    void reload();
    const timer = pollMs ? setInterval(go, pollMs) : undefined;
    document.addEventListener("visibilitychange", go);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", go);
    };
  }, [reload, pollMs]);

  const data = (state.path === path ? state.data : undefined) ?? (path ? (cache.get(path) as T | undefined) : undefined);
  return { data, error: state.path === path ? state.error : undefined, reload };
}

// Button dabane ka kaam: do dafa na chale, aur ghalti ka paigham mile
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const run = useCallback(async (work: () => Promise<unknown>) => {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await work();
      return true;
    } catch (e) {
      setError(e instanceof SendError ? e.message : "Something went wrong. Please try again.");
      if (!(e instanceof SendError)) console.error(e);
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }, []);
  return { busy, error, setError, run };
}

export const homeFor = (me: Pick<Me, "role">) => (me.role === "platform_owner" ? "/platform" : me.role === "technician" ? "/tech" : "/dashboard");
