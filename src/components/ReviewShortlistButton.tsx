"use client";

import { useState } from "react";

export function ReviewShortlistButton() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function send() {
    if (state === "sending" || state === "sent") return;
    setState("sending");
    try {
      const res = await fetch("/api/saved/review", { method: "POST" });
      if (!res.ok) throw new Error("failed");
      setState("sent");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={send} disabled={state === "sending" || state === "sent"} className="btn btn-primary w-full sm:w-auto disabled:opacity-60">
        {state === "sending" ? "Sending…" : state === "sent" ? "Request sent" : "Ask us to review these"}
      </button>
      {state === "sent" ? (
        <p className="text-sm text-success">We’ll look at this shortlist and follow up by email and phone.</p>
      ) : null}
      {state === "error" ? <p className="text-sm text-danger">Couldn’t send that. Try again in a moment.</p> : null}
    </div>
  );
}
