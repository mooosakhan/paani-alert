"use client";

import { useEffect, useRef, useState } from "react";
import { post, SendError } from "@/lib/client";
import { compressPhoto } from "@/lib/compress";

type Photo = { url: string; blob: Blob };

// Photo chunte hi chhoti ho kar jana shuru ho jati hai. Jab tak banda masla chune, photo pahunch chuki hoti hai.
export function usePhoto(org: string) {
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [preparing, setPreparing] = useState(false);
  const upload = useRef<Promise<string> | null>(null);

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
    return sending;
  }

  return {
    photo,
    preparing,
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
      upload.current = null;
    },
  };
}
