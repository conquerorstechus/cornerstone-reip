import { NextResponse } from "next/server";
import { getViewer, toggleSaved } from "@/lib/accounts";
import { landById, propertyById } from "@/lib/data";
import { addLead } from "@/lib/leads-store";
import { leadWebhookUrl, postWebhook } from "@/lib/webhook";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const viewer = await getViewer();
  if (!viewer) {
    return NextResponse.json({ error: "Sign in to save properties." }, { status: 401 });
  }

  let body: { dealId?: string; dealType?: string } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const dealId = body.dealId?.trim() ?? "";
  const dealType = body.dealType === "land" ? "land" : "property";
  if (!dealId) return NextResponse.json({ error: "dealId is required" }, { status: 400 });

  const property = dealType === "property" ? await propertyById(dealId, true) : null;
  const land = dealType === "land" ? await landById(dealId, true) : null;
  if (!property && !land) return NextResponse.json({ error: "Unknown deal" }, { status: 404 });

  const toggled = await toggleSaved(viewer.id, { id: dealId, kind: dealType });
  if (!toggled.ok) return NextResponse.json({ error: "Account not found" }, { status: 401 });

  if (toggled.saved) {
    const snapshot =
      property != null
        ? {
            dealType: "property" as const,
            rank: property.rank,
            address: property.address,
            city: property.city,
            state: property.state,
            zip: property.zip,
            ask: property.offer || property.ask,
            cashFlow: property.cashFlow,
          }
        : {
            dealType: "land" as const,
            rank: land!.rank,
            address: land!.address,
            city: land!.city,
            state: "FL",
            zip: land!.zip,
            ask: land!.offer || land!.asking,
            cashFlow: land!.cashFlow ?? 0,
          };

    const note = `#${snapshot.rank ?? "—"} ${snapshot.city} · $${snapshot.cashFlow}/mo`;
    const payload = {
      action: "property_saved",
      source: "saved",
      requestedAt: new Date().toISOString(),
      name: viewer.name,
      email: viewer.email,
      phone: viewer.phone,
      ...snapshot,
      dealId,
      note,
    };
    const delivered = await postWebhook(leadWebhookUrl(), payload);
    await addLead({
      kind: "saved",
      name: viewer.name,
      email: viewer.email,
      phone: viewer.phone,
      source: "saved",
      delivered,
      userId: viewer.id,
      dealId,
      dealType: snapshot.dealType,
      rank: snapshot.rank,
      address: snapshot.address,
      city: snapshot.city,
      state: snapshot.state,
      zip: snapshot.zip,
      ask: snapshot.ask,
      cashFlow: snapshot.cashFlow,
      note,
    });
  }

  return NextResponse.json({ ok: true, saved: toggled.saved });
}
