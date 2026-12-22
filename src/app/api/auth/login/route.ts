import { NextResponse } from "next/server";
import { loginUser } from "@/lib/accounts";
import { sessionCookieOptions, SESSION_COOKIE } from "@/lib/auth";
import { validEmail } from "@/lib/viewer";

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

export async function POST(req: Request) {
  let body: { email?: string; password?: string } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase() ?? "";
  const password = body.password ?? "";
  if (!validEmail(email) || !password) {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }
  if (limited(email)) {
    return NextResponse.json({ error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
  }

  try {
    const result = await loginUser(email, password);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 401 });
    }

    const res = NextResponse.json({ ok: true, role: result.user.role, name: result.user.name });
    res.cookies.set(SESSION_COOKIE, result.token, sessionCookieOptions());
    return res;
  } catch (err) {
    console.error("Login failed", err);
    return NextResponse.json({ error: "Could not sign you in. Try again." }, { status: 500 });
  }
}
