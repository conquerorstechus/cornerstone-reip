import { NextResponse } from "next/server";
import { createUser } from "@/lib/accounts";
import { sessionCookieOptions, SESSION_COOKIE } from "@/lib/auth";
import { addLead } from "@/lib/leads-store";
import { isInterest, validEmail, validPassword, validPhone, type Interest } from "@/lib/viewer";
import { leadWebhookUrl, postWebhook } from "@/lib/webhook";

export const runtime = "nodejs";

const hits = new Map<string, { n: number; reset: number }>();

function limited(key: string): boolean {
  const now = Date.now();
  const row = hits.get(key);
  if (!row || row.reset < now) {
    hits.set(key, { n: 1, reset: now + 15 * 60 * 1000 });
    return false;
  }
  row.n += 1;
  return row.n > 20;
}

function optionalMoney(value: unknown): number | undefined {
  if (value == null || value === "") return undefined;
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 100_000_000) return undefined;
  return Math.round(n);
}

export async function POST(req: Request) {
  try {
    return await createAccount(req);
  } catch (err) {
    console.error("Signup failed", err);
    return NextResponse.json({ error: "Could not create that account. Try again." }, { status: 500 });
  }
}

async function createAccount(req: Request) {
  let body: {
    name?: string;
    email?: string;
    phone?: string;
    password?: string;
    budget?: number | string;
    minCashFlow?: number | string;
    interests?: string[];
  } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const name = body.name?.trim() ?? "";
  const email = body.email?.trim().toLowerCase() ?? "";
  const phone = body.phone?.trim() ?? "";
  const password = body.password ?? "";
  if (!name || name.length > 80 || !validEmail(email) || !validPhone(phone) || !validPassword(password)) {
    return NextResponse.json(
      { error: "Name, a valid email, a phone number, and a password of at least 8 characters are required." },
      { status: 400 },
    );
  }
  if (limited(email)) {
    return NextResponse.json({ error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
  }

  const interests = (body.interests ?? []).filter(isInterest) as Interest[];
  const budget = optionalMoney(body.budget);
  const minCashFlow = optionalMoney(body.minCashFlow);

  const result = await createUser({ name, email, phone, password, budget, minCashFlow, interests });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }

  const note = [
    budget ? `Budget $${budget.toLocaleString("en-US")}` : null,
    minCashFlow ? `Min cash flow $${minCashFlow.toLocaleString("en-US")}/mo` : null,
    interests.length ? `Looking at ${interests.join(", ")}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const payload = {
    action: "account_created",
    source: "signup",
    requestedAt: new Date().toISOString(),
    name,
    email,
    phone,
    budget: budget ?? null,
    minCashFlow: minCashFlow ?? null,
    interests,
    note,
  };

  const delivered = await postWebhook(leadWebhookUrl(), payload);
  await addLead({
    kind: "account",
    name,
    email,
    phone,
    source: "signup",
    delivered,
    userId: result.user.id,
    note: note || "New account",
    cashFlow: minCashFlow,
    ask: budget,
  });

  const res = NextResponse.json({ ok: true, role: result.user.role, name: result.user.name });
  res.cookies.set(SESSION_COOKIE, result.token, sessionCookieOptions());
  return res;
}
