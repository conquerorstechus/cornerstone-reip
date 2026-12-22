import { NextRequest, NextResponse } from "next/server";
import { getViewer } from "@/lib/accounts";
import { landById, propertyById } from "@/lib/data";
import { addLead, type Lead } from "@/lib/leads-store";
import { leadWebhookUrl, postWebhook } from "@/lib/webhook";

export const runtime = "nodejs";

type MortgageQuote = {
  price?: number;
  downPayment?: number;
  downPct?: number;
  rate?: number;
  program?: string;
  zip?: string;
  loanAmount?: number;
  taxes?: number;
  insurance?: number;
  hoa?: number;
};

/** Lead capture: store every request, then deliver street address via email + SMS (n8n). */
export async function POST(req: NextRequest) {
  let body: {
    dealId?: string;
    dealType?: "property" | "land" | "mortgage";
    source?: string;
    deliverImmediately?: boolean;
    name?: string;
    email?: string;
    phone?: string;
    mortgage?: MortgageQuote;
  } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const viewer = await getViewer();
  const email = (body.email?.trim() || viewer?.email || "").trim();
  const phone = (body.phone?.trim() || viewer?.phone || "").trim();
  if (!email || !phone) {
    return NextResponse.json({ error: "email and phone are required" }, { status: 400 });
  }

  const name = (body.name?.trim() || viewer?.name || "").trim();

  async function finish(payload: unknown, lead: Omit<Lead, "id" | "createdAt" | "delivered">) {
    const delivered = await postWebhook(leadWebhookUrl(), payload);
    await addLead({ ...lead, delivered });
    if (!delivered) {
      return NextResponse.json({ error: "Could not record this enquiry" }, { status: 502 });
    }
    return NextResponse.json({ ok: true, delivered: true });
  }

  if (body.dealType === "mortgage" || body.source === "mortgage-quote") {
    const m = body.mortgage ?? {};
    const note = `Price ${m.price ?? "n/a"} · down ${m.downPct ?? "n/a"}% · rate ${m.rate ?? "n/a"}% · ${m.program ?? "program n/a"}`;
    const payload = {
      action: "mortgage_quote_request",
      deliverImmediately: body.deliverImmediately !== false,
      source: body.source ?? "mortgage-quote",
      requestedAt: new Date().toISOString(),
      name,
      email,
      phone,
      dealType: "mortgage" as const,
      mortgage: {
        price: m.price ?? null,
        downPayment: m.downPayment ?? null,
        downPct: m.downPct ?? null,
        rate: m.rate ?? null,
        program: m.program ?? null,
        zip: m.zip ?? null,
        loanAmount: m.loanAmount ?? null,
        taxes: m.taxes ?? null,
        insurance: m.insurance ?? null,
        hoa: m.hoa ?? null,
      },
      messageToLead: `Thanks — Arki Koul at Shopwise Mortgage will follow up with a Closing Disclosure–level quote for your scenario (price ${m.price ?? "n/a"}, down ${m.downPct ?? "n/a"}%, rate ${m.rate ?? "n/a"}%).`,
    };

    return finish(payload, {
      kind: "mortgage",
      name,
      email,
      phone,
      source: body.source ?? "mortgage-quote",
      dealType: "mortgage",
      zip: m.zip,
      ask: m.price,
      note,
    });
  }

  const dealId = body.dealId?.trim();
  if (!dealId) {
    return NextResponse.json({ error: "dealId is required" }, { status: 400 });
  }

  const dealType = body.dealType === "land" ? "land" : "property";
  const property = dealType === "property" ? await propertyById(dealId, true) : null;
  const land = dealType === "land" ? await landById(dealId, true) : null;
  if (!property && !land) {
    return NextResponse.json({ error: "Unknown deal" }, { status: 404 });
  }

  const payload =
    property != null
      ? {
          action: "send_deal_to_lead",
          deliverImmediately: body.deliverImmediately !== false,
          source: body.source ?? "high-roi",
          requestedAt: new Date().toISOString(),
          name,
          email,
          phone,
          dealType: "property" as const,
          dealId: property.id,
          rank: property.rank,
          address: property.address,
          city: property.city,
          state: property.state,
          zip: property.zip,
          ask: property.ask,
          offer: property.offer,
          rent: property.rent,
          cashFlow: property.cashFlow,
          beds: property.beds,
          baths: property.baths,
          sqft: property.sqft,
          homeKind: property.homeKind ?? "sfh",
          messageToLead: `Here is the listing you requested: ${property.address}, ${property.city}, ${property.state} ${property.zip}. Ask ${property.ask}. Offer ${property.offer}. Est. rent ${property.rent}/mo. Cash flow ${property.cashFlow}/mo.`,
        }
      : {
          action: "send_deal_to_lead",
          deliverImmediately: body.deliverImmediately !== false,
          source: body.source ?? "high-roi",
          requestedAt: new Date().toISOString(),
          name,
          email,
          phone,
          dealType: "land" as const,
          dealId: land!.id,
          rank: land!.rank,
          address: land!.address,
          city: land!.city,
          state: "FL",
          zip: land!.zip,
          ask: land!.asking,
          offer: land!.offer ?? land!.asking,
          acres: land!.acres,
          cashFlow: land!.cashFlow ?? 0,
          messageToLead: `Here is the lot you requested: ${land!.address}, ${land!.city}, FL ${land!.zip}. Asking ${land!.asking}. ${land!.acres} acres.`,
        };

  const leadBase =
    property != null
      ? {
          dealId: property.id,
          dealType: "property",
          rank: property.rank,
          address: property.address,
          city: property.city,
          state: property.state,
          zip: property.zip,
          ask: property.offer || property.ask,
          cashFlow: property.cashFlow,
          note: `#${property.rank ?? "—"} ${property.city} · ${property.homeKind ?? "sfh"}`,
        }
      : {
          dealId: land!.id,
          dealType: "land",
          rank: land!.rank,
          address: land!.address,
          city: land!.city,
          state: "FL",
          zip: land!.zip,
          ask: land!.offer || land!.asking,
          cashFlow: land!.cashFlow ?? 0,
          note: `#${land!.rank ?? "—"} ${land!.city} · land`,
        };

  return finish(payload, {
    kind: "address",
    name,
    email,
    phone,
    source: body.source ?? "high-roi",
    ...leadBase,
  });
}
