"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { INTERESTS, type Interest } from "../lib/viewer";

const INTEREST_LABEL: Record<Interest, string> = {
  sfh: "Single family",
  condo: "Condos",
  townhouse: "Townhomes",
  land: "Land",
};

export function AuthForm({
  mode,
  nextPath,
}: {
  mode: "login" | "signup";
  nextPath: string | null;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const signup = mode === "signup";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const data = new FormData(e.currentTarget);
    setPending(true);
    setError("");

    const interests = INTERESTS.filter((id) => data.get(`interest-${id}`) === "on");
    const payload = signup
      ? {
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? ""),
          phone: String(data.get("phone") ?? ""),
          password: String(data.get("password") ?? ""),
          budget: String(data.get("budget") ?? ""),
          minCashFlow: String(data.get("minCashFlow") ?? ""),
          interests,
        }
      : {
          email: String(data.get("email") ?? ""),
          password: String(data.get("password") ?? ""),
        };

    try {
      const res = await fetch(signup ? "/api/auth/signup" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string; role?: string };
      if (!res.ok) {
        setError(body.error || "Could not sign you in.");
        return;
      }
      const dest = nextPath || (body.role === "admin" ? "/admin" : "/");
      router.push(dest);
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form method="post" action="/signup" onSubmit={onSubmit} className="card space-y-4 p-5 sm:p-6">
      <div>
        <p className="eyebrow text-magenta">{signup ? "CREATE ACCOUNT" : "WELCOME BACK"}</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">
          {signup ? "Save deals and download the book" : "Log in"}
        </h1>
        <p className="mt-1 text-sm text-taupe">
          {signup
            ? "Your account keeps a shortlist and unlocks the full spreadsheet of every ranked deal."
            : "Pick up your saved properties and the downloadable deal book."}
        </p>
      </div>

      {signup ? (
        <Field label="Name" name="name" autoComplete="name" required />
      ) : null}
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      {signup ? (
        <Field label="Phone" name="phone" type="tel" autoComplete="tel" required />
      ) : null}
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete={signup ? "new-password" : "current-password"}
        required
        minLength={signup ? 8 : undefined}
        hint={signup ? "At least 8 characters." : undefined}
      />

      {signup ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Budget (optional)" name="budget" type="number" inputMode="numeric" min={0} placeholder="250000" />
          <Field
            label="Min cash flow / mo (optional)"
            name="minCashFlow"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="400"
          />
        </div>
      ) : null}

      {signup ? (
        <fieldset>
          <legend className="eyebrow">Interested in</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {INTERESTS.map((id) => (
              <label key={id} className="flex min-h-11 items-center gap-2 rounded-lg bg-paper px-3 text-sm font-semibold text-navy">
                <input type="checkbox" name={`interest-${id}`} className="h-4 w-4 accent-magenta" />
                {INTEREST_LABEL[id]}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      {error ? <p className="text-sm text-danger">{error}</p> : null}

      <button type="submit" disabled={pending} className="btn btn-primary w-full disabled:opacity-60">
        {pending ? "Please wait…" : signup ? "Create account" : "Log in"}
      </button>

      <p className="text-sm text-taupe">
        {signup ? (
          <>
            Already have an account?{" "}
            <Link href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"} className="font-semibold text-blue hover:underline">
              Log in
            </Link>
          </>
        ) : (
          <>
            New here?{" "}
            <Link href={nextPath ? `/signup?next=${encodeURIComponent(nextPath)}` : "/signup"} className="font-semibold text-blue hover:underline">
              Create an account
            </Link>
          </>
        )}
      </p>
    </form>
  );
}

function Field({
  label,
  hint,
  ...props
}: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="eyebrow">{label}</span>
      <input
        {...props}
        className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2.5 outline-none focus:border-blue focus:bg-white"
      />
      {hint ? <span className="mt-1 block text-xs text-taupe">{hint}</span> : null}
    </label>
  );
}
