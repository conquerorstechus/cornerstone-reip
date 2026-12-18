"use client";

import { useState } from "react";
import { INTERESTS, type Interest } from "../lib/viewer";

const LABEL: Record<Interest, string> = {
  sfh: "Single family",
  condo: "Condos",
  townhouse: "Townhomes",
  land: "Land",
};

export function WatchListForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === "sending") return;
    const data = new FormData(e.currentTarget);
    setState("sending");
    setMessage("");
    try {
      const res = await fetch("/api/watch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? ""),
          phone: String(data.get("phone") ?? ""),
          minCashFlow: String(data.get("minCashFlow") ?? ""),
          interests: INTERESTS.filter((id) => data.get(`watch-${id}`) === "on"),
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setMessage(body.error || "Could not save that alert.");
        setState("error");
        return;
      }
      setState("sent");
    } catch {
      setMessage("Could not reach the server.");
      setState("error");
    }
  }

  if (state === "sent") {
    return (
      <p className="rounded-lg bg-paper px-4 py-3 text-sm font-semibold text-success">
        You’re on the alert. We’ll text and email you when a ranked deal clears that cash flow.
      </p>
    );
  }

  return (
    <form method="post" action="/api/watch" onSubmit={onSubmit} className="mt-4 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input name="name" required autoComplete="name" placeholder="Name" className="w-full rounded-lg border border-line bg-paper px-3 py-2.5 outline-none focus:border-blue focus:bg-white" />
        <input name="email" required type="email" autoComplete="email" placeholder="Email" className="w-full rounded-lg border border-line bg-paper px-3 py-2.5 outline-none focus:border-blue focus:bg-white" />
        <input name="phone" required type="tel" autoComplete="tel" placeholder="Phone" className="w-full rounded-lg border border-line bg-paper px-3 py-2.5 outline-none focus:border-blue focus:bg-white" />
        <input name="minCashFlow" required type="number" min={0} inputMode="numeric" placeholder="Min cash flow / mo" className="w-full rounded-lg border border-line bg-paper px-3 py-2.5 outline-none focus:border-blue focus:bg-white" />
      </div>
      <div className="flex flex-wrap gap-2">
        {INTERESTS.map((id) => (
          <label key={id} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-paper px-3 text-sm font-semibold text-navy ring-1 ring-line">
            <input type="checkbox" name={`watch-${id}`} className="h-4 w-4 accent-magenta" />
            {LABEL[id]}
          </label>
        ))}
      </div>
      {state === "error" ? <p className="text-sm text-danger">{message}</p> : null}
      <button type="submit" disabled={state === "sending"} className="btn btn-primary w-full sm:w-auto disabled:opacity-60">
        {state === "sending" ? "Saving…" : "Text me matching deals"}
      </button>
    </form>
  );
}
