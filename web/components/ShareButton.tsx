"use client";

import { useState } from "react";
import { Icon } from "./ui";

export function ShareButton({ title, className }: { title: string; className: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href.split("#")[0];
    if (navigator.share) {
      // Banda share sheet band kar de to yeh error nahi hai.
      await navigator.share({ title, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  return (
    <button type="button" onClick={share} aria-label="Share" className={className}>
      <Icon name={copied ? "check" : "share"} />
      <span role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </span>
    </button>
  );
}
