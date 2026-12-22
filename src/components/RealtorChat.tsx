"use client";

import { MessageCircle, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { PublicViewer } from "../lib/viewer";

type Turn = { role: "user" | "assistant"; text: string };

const STARTER: Turn = {
  role: "assistant",
  text: "Hi, I’m Sam’s assistant. Ask about this week’s Tampa deals, cash flow, or a showing. If you want Sam to follow up, leave your name, email, and phone.",
};

function sessionKey() {
  const existing = sessionStorage.getItem("reip-chat-session");
  if (existing) return existing;
  const next = crypto.randomUUID();
  sessionStorage.setItem("reip-chat-session", next);
  return next;
}

export function RealtorChat({ viewer }: { viewer: PublicViewer | null }) {
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState("");
  const [turns, setTurns] = useState<Turn[]>([STARTER]);
  const [contact, setContact] = useState({
    name: viewer?.name ?? "",
    email: viewer?.email ?? "",
    phone: viewer?.phone ?? "",
  });
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [turns, open]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || pending) return;
    setPending(true);
    setDraft("");
    setTurns((prev) => [...prev, { role: "user", text: message }]);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sessionKey(),
          message,
          name: contact.name,
          email: contact.email,
          phone: contact.phone,
          page: window.location.pathname,
          history: turns,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        reply?: string;
        contact?: { name?: string; email?: string; phone?: string } | null;
        error?: string;
      };
      if (body.contact) {
        setContact({
          name: body.contact.name || contact.name,
          email: body.contact.email || contact.email,
          phone: body.contact.phone || contact.phone,
        });
      }
      setTurns((prev) => [
        ...prev,
        { role: "assistant", text: body.reply || body.error || "I couldn’t send that. Try again in a moment." },
      ]);
    } catch {
      setTurns((prev) => [...prev, { role: "assistant", text: "I couldn’t reach the chat. Try again in a moment." }]);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="no-print">
      {open ? (
        <section
          role="dialog"
          aria-labelledby={titleId}
          className="fixed right-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 flex h-[min(32rem,70dvh)] w-[min(24rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl lg:right-6 lg:bottom-6"
        >
          <header className="flex items-center justify-between gap-3 border-b border-line bg-navy px-4 py-3 text-white">
            <div>
              <p className="text-[11px] font-bold tracking-[0.14em] text-white/70 uppercase">Realtor chat</p>
              <h2 id={titleId} className="text-base font-semibold">
                Chat with Sam
              </h2>
            </div>
            <button
              type="button"
              aria-label="Close chat"
              onClick={() => setOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/10"
            >
              <X size={18} />
            </button>
          </header>
          <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto bg-paper px-3 py-3">
            {turns.map((turn, index) => (
              <p
                key={`${turn.role}-${index}`}
                className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                  turn.role === "user" ? "ml-auto bg-navy text-white" : "bg-white text-navy ring-1 ring-line"
                }`}
              >
                {turn.text}
              </p>
            ))}
          </div>
          <form
            className="border-t border-line bg-white p-3"
            onSubmit={(e) => {
              e.preventDefault();
              void send(draft);
            }}
          >
            <label className="sr-only" htmlFor="realtor-chat-input">
              Message
            </label>
            <div className="flex gap-2">
              <input
                id="realtor-chat-input"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Ask about a deal or leave your phone"
                className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-paper px-3 text-sm outline-none focus:border-blue"
              />
              <button type="submit" disabled={pending || !draft.trim()} className="btn btn-primary disabled:opacity-50">
                Send
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {open ? null : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed right-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 flex h-14 items-center gap-2 rounded-full bg-magenta px-4 text-sm font-bold text-white shadow-lg lg:right-6 lg:bottom-6"
        >
          <MessageCircle size={20} />
          Chat with Sam
        </button>
      )}
    </div>
  );
}
