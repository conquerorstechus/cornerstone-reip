"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { PublicViewer } from "../lib/viewer";

export function AccountMenu({ viewer }: { viewer: PublicViewer | null }) {
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  async function logout() {
    if (pending) return;
    setPending(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  if (!viewer) {
    return (
      <Link href="/login" className="btn btn-primary h-10 min-h-10 shrink-0 px-3 text-sm">
        Log in
      </Link>
    );
  }

  const first = viewer.name.split(" ")[0] || "Account";

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-10 max-w-[9rem] items-center gap-2 rounded-lg bg-navy px-3 text-sm font-semibold text-white"
      >
        <span className="truncate">{first}</span>
      </button>
      {open ? (
        <button
          type="button"
          aria-label="Close account menu"
          className="fixed inset-0 z-30 cursor-default"
          onClick={() => setOpen(false)}
        />
      ) : null}
      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-56 rounded-xl border border-line bg-white p-2 shadow-lg"
        >
          <p className="truncate px-2 py-1.5 text-xs text-taupe">{viewer.email}</p>
          <MenuLink href="/saved">Saved ({viewer.saved.length})</MenuLink>
          <MenuLink href="/account">Account & download</MenuLink>
          {viewer.role === "admin" ? <MenuLink href="/admin">Leads</MenuLink> : null}
          <button
            type="button"
            role="menuitem"
            onClick={logout}
            disabled={pending}
            className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left text-sm font-semibold text-navy hover:bg-paper disabled:opacity-60"
          >
            <LogOut size={16} strokeWidth={1.75} aria-hidden />
            Log out
          </button>
        </div>
      ) : null}
    </div>
  );
}

function MenuLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      role="menuitem"
      className="flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-navy hover:bg-paper"
    >
      {children}
    </Link>
  );
}
