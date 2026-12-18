"use client";

import { Bookmark } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SaveDealButton({
  dealId,
  dealType,
  initialSaved,
  compact = false,
}: {
  dealId: string;
  dealType: "property" | "land";
  initialSaved: boolean;
  compact?: boolean;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [pending, setPending] = useState(false);

  async function toggle() {
    if (pending) return;
    setPending(true);
    try {
      const res = await fetch("/api/saved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dealId, dealType }),
      });
      if (res.status === 401) {
        const next = `${window.location.pathname}${window.location.search}`;
        window.location.href = `/login?next=${encodeURIComponent(next)}`;
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as { saved?: boolean };
      setSaved(Boolean(data.saved));
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={saved}
      className={
        compact
          ? `inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2 disabled:opacity-60 ${
              saved ? "bg-magenta/10 text-magenta" : "text-navy ring-1 ring-line hover:bg-paper"
            }`
          : `btn shrink-0 px-3 ${saved ? "bg-magenta/10 text-magenta ring-1 ring-magenta/30" : "btn-secondary"} disabled:opacity-60`
      }
    >
      <Bookmark size={compact ? 16 : 18} strokeWidth={1.75} fill={saved ? "currentColor" : "none"} aria-hidden />
      {compact ? <span className="sr-only">{saved ? "Saved" : "Save"}</span> : <span className="ml-1.5">{saved ? "Saved" : "Save"}</span>}
    </button>
  );
}
