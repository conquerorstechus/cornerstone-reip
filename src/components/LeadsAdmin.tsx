"use client";

import { useMemo, useState } from "react";
import { toCsv } from "../lib/csv";
import type { Lead, LeadKind } from "../lib/leads-store";

const FILTERS: { id: "all" | LeadKind; label: string }[] = [
  { id: "all", label: "All" },
  { id: "address", label: "Addresses" },
  { id: "mortgage", label: "Mortgage" },
  { id: "account", label: "Accounts" },
  { id: "saved", label: "Saves" },
  { id: "review", label: "Reviews" },
  { id: "watch", label: "Alerts" },
  { id: "download", label: "Downloads" },
  { id: "subscribe", label: "Subscribe" },
  { id: "chat", label: "Chats" },
];

const KIND_LABEL: Record<LeadKind, string> = {
  address: "Address request",
  mortgage: "Mortgage quote",
  account: "New account",
  saved: "Saved a deal",
  review: "Shortlist review",
  watch: "Cash-flow alert",
  download: "Book download",
  subscribe: "Digest signup",
  chat: "Website chat",
};

function when(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function LeadsAdmin({ leads }: { leads: Lead[] }) {
  const [kind, setKind] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [q, setQ] = useState("");

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const lead of leads) map.set(lead.kind, (map.get(lead.kind) ?? 0) + 1);
    return map;
  }, [leads]);

  const shown = useMemo(() => {
    const query = q.trim().toLowerCase();
    return leads.filter((lead) => {
      if (kind !== "all" && lead.kind !== kind) return false;
      if (!query) return true;
      return [lead.name, lead.email, lead.phone, lead.city, lead.address, lead.note, lead.zip]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [leads, kind, q]);

  function download() {
    const csv = toCsv(
      ["when", "kind", "name", "email", "phone", "city", "address", "ask", "cashFlow", "delivered", "note"],
      shown.map((lead) => [
        lead.createdAt,
        lead.kind,
        lead.name,
        lead.email,
        lead.phone,
        lead.city ?? "",
        lead.address ?? "",
        lead.ask ?? "",
        lead.cashFlow ?? "",
        lead.delivered ? "yes" : "no",
        lead.note ?? "",
      ]),
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "reip-leads.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="All leads" value={String(leads.length)} />
        <Stat label="Address requests" value={String(counts.get("address") ?? 0)} />
        <Stat label="New accounts" value={String(counts.get("account") ?? 0)} />
        <Stat label="Saved deals" value={String(counts.get("saved") ?? 0)} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name, email, phone, city"
          className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-blue sm:max-w-sm"
        />
        <button type="button" onClick={download} className="btn btn-secondary shrink-0">
          Download these leads
        </button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {FILTERS.map((item) => {
          const selected = item.id === kind;
          const n = item.id === "all" ? leads.length : (counts.get(item.id) ?? 0);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setKind(item.id)}
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-semibold ${
                selected ? "bg-navy text-white" : "bg-white text-taupe ring-1 ring-line"
              }`}
            >
              {item.label}
              <span className={selected ? "text-white/60" : "text-taupe-2"}>{n}</span>
            </button>
          );
        })}
      </div>

      <p className="text-sm text-taupe">
        {shown.length} {shown.length === 1 ? "lead" : "leads"}
      </p>

      <div className="space-y-3 lg:hidden">
        {shown.map((lead) => (
          <article key={lead.id} className="card space-y-2 p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="eyebrow">{KIND_LABEL[lead.kind]}</p>
              <p className="text-xs text-taupe">{when(lead.createdAt)}</p>
            </div>
            <p className="font-semibold text-navy">{lead.name || "No name"}</p>
            <p className="text-sm">
              <a className="text-blue hover:underline" href={`mailto:${lead.email}`}>{lead.email}</a>
              {" · "}
              <a className="text-blue hover:underline" href={`tel:${lead.phone}`}>{lead.phone}</a>
            </p>
            <LeadDetail lead={lead} />
          </article>
        ))}
      </div>

      <div className="card hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[56rem] text-left text-sm">
          <thead className="border-b border-line text-[11px] tracking-[0.14em] text-taupe uppercase">
            <tr>
              <th className="px-3 py-3 font-bold">When</th>
              <th className="px-3 py-3 font-bold">Kind</th>
              <th className="px-3 py-3 font-bold">Contact</th>
              <th className="px-3 py-3 font-bold">Deal</th>
              <th className="px-3 py-3 font-bold">Sent</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((lead) => (
              <tr key={lead.id} className="border-t border-line align-top">
                <td className="px-3 py-3 whitespace-nowrap text-taupe">{when(lead.createdAt)}</td>
                <td className="px-3 py-3 font-semibold text-navy">{KIND_LABEL[lead.kind]}</td>
                <td className="px-3 py-3">
                  <div className="font-semibold text-navy">{lead.name || "—"}</div>
                  <a className="text-blue hover:underline" href={`mailto:${lead.email}`}>{lead.email}</a>
                  <div>
                    <a className="text-blue hover:underline" href={`tel:${lead.phone}`}>{lead.phone}</a>
                  </div>
                </td>
                <td className="px-3 py-3">
                  <LeadDetail lead={lead} />
                </td>
                <td className={`px-3 py-3 font-semibold ${lead.delivered ? "text-success" : "text-danger"}`}>
                  {lead.delivered ? "Yes" : "No"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!shown.length ? <p className="text-sm text-taupe">No leads match that filter.</p> : null}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <p className="eyebrow">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold text-navy">{value}</p>
    </div>
  );
}

function LeadDetail({ lead }: { lead: Lead }) {
  const place = [lead.address, lead.city, lead.state, lead.zip].filter(Boolean).join(", ");
  return (
    <div className="text-sm text-taupe">
      {place ? <p className="font-semibold text-navy">{place}</p> : null}
      {lead.rank ? <p>Rank #{lead.rank}</p> : null}
      {lead.note ? <p>{lead.note}</p> : null}
    </div>
  );
}
