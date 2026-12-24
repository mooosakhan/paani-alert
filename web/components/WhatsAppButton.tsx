"use client";

// Hum khud koi message nahi bhejte. Banda link apne hi WhatsApp par rakh leta hai.
export function WhatsAppButton({ text, className }: { text: string; className: string }) {
  function open() {
    const link = window.location.href.split("#")[0];
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text}: ${link}`)}`, "_blank", "noopener");
  }
  return (
    <button type="button" onClick={open} className={className}>
      Save link on WhatsApp
    </button>
  );
}
