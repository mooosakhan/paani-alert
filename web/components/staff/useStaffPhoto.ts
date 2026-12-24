"use client";

import { useEffect, useRef, useState } from "react";
import { SendError } from "@/lib/client";
import { compressPhoto } from "@/lib/compress";
import { staffApi } from "@/lib/staff";

// Repair ki photo. Foran bhejna shuru, aur fail ho to "Mark as fixed" par dobara.
export function useStaffPhoto(path: "/tech/photos" | "/manage/photos") {
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [preparing, setPreparing] = useState(false);
  const sending = useRef<Promise<string> | null>(null);
  const url = photo?.url;
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  function start(blob: Blob) {
    const form = new FormData();
    form.set("photo", blob, "photo.jpg");
    const mine = staffApi<{ id: string }>(path, "POST", form).then((r) => r.id);
    mine.catch(() => void (sending.current === mine && (sending.current = null)));
    return (sending.current = mine);
  }
  return {
    photo,
    preparing,
    async choose(file: File) {
      setPreparing(true);
      const blob = await compressPhoto(file).catch(() => {
        throw new SendError("This photo could not be opened. Take another one.", "photo");
      }).finally(() => setPreparing(false));
      setPhoto({ blob, url: URL.createObjectURL(blob) });
      start(blob).catch(() => {});
    },
    id: async () => (photo ? (sending.current ?? start(photo.blob)) : undefined),
    forget: () => void (sending.current = null),
  };
}
