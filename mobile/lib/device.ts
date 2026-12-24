import { load, save } from "./cache";

// Is phone ki pehchan, naam ya number nahi. Aik hi phone dobara maange to ginti nahi barhti.
let making: Promise<string> | null = null;
export const deviceId = () =>
  (making ??= (async () => {
    const old = await load<string>("device");
    if (old) return old;
    const id = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
    await save("device", id);
    return id;
  })());
