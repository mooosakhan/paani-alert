"use client";

import type { ChangeEvent, Ref } from "react";

export function PhotoInput({ ref, onFile }: { ref: Ref<HTMLInputElement>; onFile: (file: File) => void }) {
  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) onFile(file);
  }
  return (
    <input ref={ref} type="file" accept="image/*" capture="environment" onChange={onChange} className="hidden" aria-label="Photo of the problem" />
  );
}
