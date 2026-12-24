"use client";

import { Icon, outlineButton } from "./ui";

// Hum khud koi message nahi bhejte. Banda link apne hi WhatsApp par rakh leta hai.
export function WhatsAppButton({ text }: { text: string }) {
  function open() {
    const link = window.location.href.split("#")[0];
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text}: ${link}`)}`, "_blank", "noopener");
  }
  return (
    <button type="button" onClick={open} className={outlineButton}>
      <Icon name="whatsapp" size={21} />
      Save link on WhatsApp
    </button>
  );
}
