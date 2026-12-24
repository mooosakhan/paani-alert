import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { load, save } from "./cache";
import { SD, UR } from "./words";

export type Lang = "en" | "ur" | "sd";
export const LANGS: [Lang, string][] = [["en", "English"], ["ur", "اردو"], ["sd", "سنڌي"]];

const WORDS: Partial<Record<Lang, Record<string, string>>> = { ur: UR, sd: SD };

type T = (text: string, values?: Record<string, string | number>) => string;
const Context = createContext<{ lang: Lang | null; ready: boolean; setLang: (l: Lang) => void; t: T } | null>(null);
export const useLang = () => use(Context)!;
export const useT = () => useLang().t;

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState<Lang | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => void load<Lang>("lang").then((l) => (set(l), setReady(true))), []);
  const t: T = (text, values) => {
    let out = (lang && WORDS[lang]?.[text]) || text;
    for (const [k, v] of Object.entries(values ?? {})) out = out.replace(`{${k}}`, String(v));
    return out;
  };
  return <Context value={{ lang, ready, t, setLang: (l) => (set(l), void save("lang", l)) }}>{children}</Context>;
}
