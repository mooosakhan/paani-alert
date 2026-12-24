import type { PublicOrg } from "@paani/shared";
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";
import { api } from "./api";
import { load, save } from "./cache";

// Aam banda kis organization ka map dekh raha hai. Aik hi ho to poochne ki zaroorat nahi.
type Place = { place: PublicOrg | null; orgs: PublicOrg[] | null; error: string | null; choose: (o: PublicOrg | null) => void; reload: () => Promise<void> };
const Context = createContext<Place | null>(null);
export const usePlace = () => use(Context)!;

export function PlaceProvider({ children }: { children: ReactNode }) {
  const [place, setPlace] = useState<PublicOrg | null>(null);
  const [orgs, setOrgs] = useState<PublicOrg[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const choose = useCallback((o: PublicOrg | null) => {
    setPlace(o);
    void save("place", o);
  }, []);
  const reload = useCallback(async () => {
    try {
      const saved = await load<PublicOrg>("place");
      if (saved) setPlace(saved);
      const all = (await api<{ orgs: PublicOrg[] }>("GET", "/public/orgs")).orgs;
      const maps = all.filter((o) => o.features.includes("publicMap"));
      const now = maps.find((o) => o.slug === saved?.slug) ?? (maps.length === 1 ? maps[0] : null); // naam ya rang badla ho to taza
      setOrgs(all);
      setError(null);
      choose(now);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [choose]);
  useEffect(() => void reload(), [reload]);
  return <Context value={{ place, orgs, error, choose, reload }}>{children}</Context>;
}
