import { NextResponse } from "next/server";
import { getViewer } from "@/lib/accounts";
import { syncChatToBos } from "@/lib/bos";
import { addLead } from "@/lib/leads-store";
import { extractContact, realtorReply, type ChatTurn } from "@/lib/realtor-chat";
import { validEmail, validPhone } from "@/lib/viewer";
import { leadWebhookUrl, postWebhook } from "@/lib/webhook";

export const runtime = "nodejs";

const hits = new Map<string, { n: number; reset: number }>();

function limited(key: string) {
  const now = Date.now();
  const row = hits.get(key);
  if (!row || row.reset < now) {
    hits.set(key, { n: 1, reset: now + 15 * 60 * 1000 });
    return false;
  }
  row.n += 1;
  return row.n > 40;
}

export async function POST(req: Request) {
  let body: {
    sessionId?: string;
    message?: string;
    name?: string;
    email?: string;
    phone?: string;
    page?: string;
    history?: ChatTurn[];
  } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const sessionId = (body.sessionId ?? "").trim().slice(0, 80);
  const message = (body.message ?? "").trim().slice(0, 2000);
  if (!sessionId || !message) {
    return NextResponse.json({ error: "Message is required." }, { status: 400 });
  }
  if (limited(sessionId)) {
    return NextResponse.json({ error: "Too many messages. Try again in a few minutes." }, { status: 429 });
  }

  const viewer = await getViewer();
  const extracted = extractContact(message);
  const name = (body.name?.trim() || viewer?.name || "").slice(0, 80);
  const email = (body.email?.trim() || extracted.email || viewer?.email || "").toLowerCase();
  const phone = (body.phone?.trim() || extracted.phone || viewer?.phone || "").trim();
  const hasContact = Boolean((email && validEmail(email)) || (phone && validPhone(phone)));

  const reply = await realtorReply({
    message,
    signedIn: Boolean(viewer),
    hasContact,
  });

  const history = Array.isArray(body.history) ? body.history.slice(-20) : [];
  const transcript = [...history, { role: "user" as const, text: message }, { role: "assistant" as const, text: reply }]
    .map((turn) => `${turn.role === "user" ? "Visitor" : "Sam"}: ${turn.text}`)
    .join("\n");

  let bos = false;
  let delivered = false;
  if (hasContact) {
    bos = await syncChatToBos({
      sessionId,
      contact: { name, email, phone },
      transcript,
      page: body.page,
    });
    delivered = await postWebhook(leadWebhookUrl(), {
      action: "chat_handoff",
      source: "reip-chat",
      requestedAt: new Date().toISOString(),
      name,
      email,
      phone,
      page: body.page || null,
      note: transcript.slice(0, 1500),
      bos,
    });
    await addLead({
      kind: "chat",
      name: name || "Website chat",
      email,
      phone,
      source: "reip-chat",
      delivered: delivered || bos,
      userId: viewer?.id,
      note: transcript.slice(0, 500),
    });
  }

  return NextResponse.json({
    reply,
    contact: hasContact ? { name, email, phone } : null,
    bos,
  });
}
