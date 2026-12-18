import { NextRequest, NextResponse } from "next/server";
import { addLead } from "@/lib/leads-store";
import { postWebhook, subscribeWebhookUrl } from "@/lib/webhook";

export const runtime = "nodejs";

/** Newsletter / digest subscribe. Swap SUBSCRIBE_WEBHOOK_URL later without touching lead capture. */
export async function POST(req: NextRequest) {
  let body: { name?: string; email?: string; phone?: string; page?: string } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const name = body.name?.trim() ?? "";
  const email = body.email?.trim() ?? "";
  const phone = body.phone?.trim() ?? "";
  if (!name || !email || !phone) {
    return NextResponse.json({ error: "name, email, and phone are required" }, { status: 400 });
  }

  const page = body.page?.trim() || "";
  const payload = {
    action: "subscribe",
    source: "subscribe",
    requestedAt: new Date().toISOString(),
    name,
    email,
    phone,
    page: page || null,
  };

  const delivered = await postWebhook(subscribeWebhookUrl(), payload);
  await addLead({
    kind: "subscribe",
    name,
    email,
    phone,
    source: "subscribe",
    delivered,
    note: page ? `Signed up from ${page}` : "Digest signup",
  });
  if (!delivered) {
    return NextResponse.json({ error: "Could not record this subscription" }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
