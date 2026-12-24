"use client";

import { useEffect, useRef, useState } from "react";
import { post, SendError } from "@/lib/client";
import { compressPhoto } from "@/lib/compress";

type Photo = { url: string; blob: Blob };

// Photo chunte hi chhoti ho kar jana shuru ho jati hai. Jab tak banda masla chune, photo pahunch chuki hoti hai.
// Photo pahunchte hi AI se masla poochte hain. Sirf mashwara: jawab na aaye to banda khud chunta hai.
export function usePhoto(org: string, code?: string, onSuggest?: (problemKey: string) => void) {
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [reading, setReading] = useState(false); // AI photo dekh raha hai
  const upload = useRef<Promise<string> | null>(null);

  const suggest = useRef(onSuggest);
  useEffect(() => void (suggest.current = onSuggest), [onSuggest]);

  const url = photo?.url;
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  function start(blob: Blob) {
    const form = new FormData();
    form.set("photo", blob, "photo.jpg");
    const sending = post<{ id: string }>(`/orgs/${org}/photos`, form).then((r) => r.id);
    sending.catch(() => {
      if (upload.current === sending) upload.current = null; // report bhejte waqt dobara koshish hogi
    });
    upload.current = sending;
    if (code) setReading(true);
    if (code) sending
      .then((id) => post<{ problemKey: string | null }>(`/orgs/${org}/photos/${id}/analyze`, { code }))
      .then(({ problemKey }) => problemKey && upload.current === sending && suggest.current?.(problemKey))
      .catch(() => {}) // Gemini band ho ya der kare: report ruk nahi sakti
      .finally(() => (upload.current === sending || !upload.current) && setReading(false)); // nayi photo aa chuki ho to us ka intezar jari
    return sending;
  }

  return {
    photo,
    preparing,
    reading,
    async choose(file: File) {
      setPreparing(true);
      try {
        const blob = await compressPhoto(file);
        setPhoto({ blob, url: URL.createObjectURL(blob) });
        start(blob);
      } catch {
        throw new SendError("This photo could not be opened. Take another one, or report without a photo.", "photo");
      } finally {
        setPreparing(false);
      }
    },
    async id() {
      return photo ? (upload.current ?? start(photo.blob)) : undefined;
    },
    // Server ke paas photo na rahi ho: agli dafa phir bhejo
    forgetUpload() {
      upload.current = null;
    },
    clear() {
      setPhoto(null);
      setReading(false);
      upload.current = null;
    },
  };
}
