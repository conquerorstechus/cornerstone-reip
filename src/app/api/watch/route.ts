import { NextResponse } from "next/server";
import { getViewer } from "@/lib/accounts";
import { addLead } from "@/lib/leads-store";
import { isInterest, validEmail, validPhone, type Interest } from "@/lib/viewer";
import { leadWebhookUrl, postWebhook } from "@/lib/webhook";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let body: {
    name?: string;
    email?: string;
    phone?: string;
    minCashFlow?: number | string;
    interests?: string[];
  } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const viewer = await getViewer();
  const name = (body.name?.trim() || viewer?.name || "").trim();
  const email = (body.email?.trim() || viewer?.email || "").trim().toLowerCase();
  const phone = (body.phone?.trim() || viewer?.phone || "").trim();
  const minCashFlow = Number(body.minCashFlow);
  const interests = (body.interests ?? []).filter(isInterest) as Interest[];

  if (!name || !validEmail(email) || !validPhone(phone) || !Number.isFinite(minCashFlow) || minCashFlow < 0) {
    return NextResponse.json(
      { error: "Name, email, phone, and a cash-flow target are required." },
      { status: 400 },
    );
  }

  const note = `Alert when cash flow is at least $${Math.round(minCashFlow).toLocaleString("en-US")}/mo${
    interests.length ? ` · ${interests.join(", ")}` : ""
  }`;
  const payload = {
    action: "cashflow_watch",
    source: "watch",
    requestedAt: new Date().toISOString(),
    name,
    email,
    phone,
    minCashFlow: Math.round(minCashFlow),
    interests,
    note,
  };
  const delivered = await postWebhook(leadWebhookUrl(), payload);
  await addLead({
    kind: "watch",
    name,
    email,
    phone,
    source: "watch",
    delivered,
    userId: viewer?.id,
    cashFlow: Math.round(minCashFlow),
    note,
  });

  if (!delivered) {
    return NextResponse.json({ error: "Could not save that alert." }, { status: 502 });
  }
  return NextResponse.json({ ok: true, delivered: true });
}
