import { NextResponse } from "next/server";
import { getViewer } from "@/lib/accounts";
import { getLand, getProperties } from "@/lib/data";
import { addLead } from "@/lib/leads-store";
import { leadWebhookUrl, postWebhook } from "@/lib/webhook";

export const runtime = "nodejs";

export async function POST() {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!viewer.saved.length) {
    return NextResponse.json({ error: "Save a few properties first." }, { status: 400 });
  }

  const [properties, land] = await Promise.all([getProperties(true), getLand(true)]);
  const savedIds = new Set(viewer.saved.map((s) => s.id));
  const homes = properties.filter((p) => savedIds.has(p.id));
  const lots = land.filter((l) => savedIds.has(l.id));
  const lines = [
    ...homes.map((p) => `#${p.rank ?? "—"} ${p.city} ${p.homeKind ?? "sfh"} $${p.cashFlow}/mo`),
    ...lots.map((l) => `#${l.rank ?? "—"} ${l.city} land $${l.cashFlow ?? 0}/mo`),
  ];
  const note = `${viewer.saved.length} saved · ${lines.slice(0, 8).join(" · ")}`;

  const payload = {
    action: "review_shortlist",
    source: "saved",
    requestedAt: new Date().toISOString(),
    name: viewer.name,
    email: viewer.email,
    phone: viewer.phone,
    saved: viewer.saved,
    note,
  };
  const delivered = await postWebhook(leadWebhookUrl(), payload);
  await addLead({
    kind: "review",
    name: viewer.name,
    email: viewer.email,
    phone: viewer.phone,
    source: "saved",
    delivered,
    userId: viewer.id,
    note,
  });

  if (!delivered) {
    return NextResponse.json({ error: "Could not send that review request." }, { status: 502 });
  }
  return NextResponse.json({ ok: true, delivered: true });
}
