import { useCallback, useRef, useState } from "react";

// Button dabana: do dafa na chale, aur kharabi saaf likhi nazar aaye.
// doing: konsa button dabaya gaya (run ka doosra lafz), taake spinner sirf usi par aaye
export function useAction() {
  const [doing, setDoing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const running = useRef(false);
  const run = useCallback(async (work: () => Promise<unknown>, key = "") => {
    if (running.current) return;
    running.current = true;
    setDoing(key);
    setError("");
    try {
      await work();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      running.current = false;
      setDoing(null);
    }
  }, []);
  return { busy: doing !== null, doing, error, setError, run };
}
