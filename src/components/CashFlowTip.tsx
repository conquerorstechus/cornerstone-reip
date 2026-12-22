"use client";

import { Info } from "lucide-react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { cashFlowBreakdown, type CashFlowFigures } from "../lib/cashflow-breakdown";
import { monthly, pct, usd } from "../lib/format";

export function CashFlowTip({
  kind,
  figures,
  children,
  className = "",
}: {
  kind: "cashFlow" | "yield";
  figures: CashFlowFigures;
  children: ReactNode;
  className?: string;
}) {
  const tipId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const breakdown = cashFlowBreakdown(figures);
  const label = kind === "cashFlow" ? "How cash flow is calculated" : "How yield is calculated";

  function clearCloseTimer() {
    if (closeTimer.current != null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }

  function scheduleClose() {
    if (pinned) return;
    clearCloseTimer();
    closeTimer.current = window.setTimeout(() => setOpen(false), 140);
  }

  function close() {
    setPinned(false);
    setOpen(false);
  }

  useLayoutEffect(() => {
    if (!open || !triggerRef.current || !panelRef.current) return;
    const trigger = triggerRef.current.getBoundingClientRect();
    const panel = panelRef.current.getBoundingClientRect();
    const gap = 8;
    const pad = 12;
    let left = trigger.left;
    let top = trigger.bottom + gap;
    if (left + panel.width > window.innerWidth - pad) left = window.innerWidth - panel.width - pad;
    if (left < pad) left = pad;
    if (top + panel.height > window.innerHeight - pad) top = trigger.top - panel.height - gap;
    if (top < pad) top = pad;
    setCoords({ top, left });
  }, [open, kind, figures.cashFlow, figures.yieldPct]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        close();
        triggerRef.current?.focus();
      }
    }
    function onPointer(e: PointerEvent) {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      close();
    }
    function onReposition() {
      close();
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("scroll", onReposition, true);
    window.addEventListener("resize", onReposition);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("scroll", onReposition, true);
      window.removeEventListener("resize", onReposition);
    };
  }, [open]);

  useEffect(() => () => clearCloseTimer(), []);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`inline-flex max-w-full items-center gap-1 rounded-md text-left underline decoration-dotted decoration-current/50 underline-offset-4 hover:decoration-current ${className}`}
        aria-expanded={open}
        aria-controls={tipId}
        aria-label={label}
        onClick={() => {
          clearCloseTimer();
          if (open && pinned) {
            close();
            return;
          }
          setPinned(true);
          setOpen(true);
        }}
        onPointerEnter={(e) => {
          if (e.pointerType !== "mouse") return;
          clearCloseTimer();
          setOpen(true);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== "mouse") return;
          scheduleClose();
        }}
      >
        <span className="truncate">{children}</span>
        <Info className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
      </button>
      {open
        ? createPortal(
            <div
              ref={panelRef}
              id={tipId}
              role="dialog"
              aria-label={label}
              className="fixed z-[80] w-[min(20.5rem,calc(100vw-1.5rem))] rounded-xl bg-white p-3.5 text-left shadow-lg ring-1 ring-line"
              style={{ top: coords.top, left: coords.left }}
              onPointerEnter={(e) => {
                if (e.pointerType !== "mouse") return;
                clearCloseTimer();
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== "mouse") return;
                scheduleClose();
              }}
            >
              <p className="text-sm font-semibold text-navy">{label}</p>
              {kind === "cashFlow" ? <CashFlowLines breakdown={breakdown} /> : <YieldLines breakdown={breakdown} />}
              <p className="mt-3 border-t border-line pt-2.5 text-xs leading-relaxed text-taupe">
                Mortgage {monthly(breakdown.mortgageMonthly)}
                {breakdown.downPct != null ? ` at ${Math.round(breakdown.downPct)}% down` : " at 50% down"} is
                left out. That payment changes with the down payment, so cash flow and yield stay the
                same either way.
              </p>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function CashFlowLines({ breakdown }: { breakdown: ReturnType<typeof cashFlowBreakdown> }) {
  return (
    <dl className="mt-2.5 space-y-1.5 text-sm">
      <Line label="Rent" value={monthly(breakdown.rent)} />
      {breakdown.reserveMonthly > 0 ? (
        <Line
          label="Held back for vacancy, management, repairs"
          value={`− ${usd(breakdown.reserveMonthly)}`}
        />
      ) : null}
      <Line label="Tax" value={`− ${usd(breakdown.taxMonthly)}`} />
      <Line label="HOA" value={`− ${usd(breakdown.hoaMonthly)}`} />
      <Line label="Insurance" value={`− ${usd(breakdown.insuranceMonthly)}`} />
      <Line label="Cash flow" value={monthly(breakdown.cashFlow)} strong tone={breakdown.cashFlow >= 0 ? "good" : "bad"} />
    </dl>
  );
}

function YieldLines({ breakdown }: { breakdown: ReturnType<typeof cashFlowBreakdown> }) {
  return (
    <dl className="mt-2.5 space-y-1.5 text-sm">
      <Line label="Cash flow" value={monthly(breakdown.cashFlow)} />
      <Line label="Yearly cash flow" value={usd(breakdown.yearlyCashFlow)} />
      <Line label="Asking price" value={usd(breakdown.ask)} />
      <Line
        label="Net yield"
        value={pct(breakdown.yieldPct, 1)}
        strong
        tone={breakdown.yieldPct >= 0 ? "good" : "bad"}
      />
      <p className="pt-1 text-xs leading-relaxed text-taupe">
        Yearly cash flow divided by the asking price.
      </p>
    </dl>
  );
}

function Line({
  label,
  value,
  strong,
  tone,
}: {
  label: string;
  value: string;
  strong?: boolean;
  tone?: "good" | "bad";
}) {
  return (
    <div className={`flex items-baseline justify-between gap-3 ${strong ? "border-t border-line pt-1.5 font-semibold" : ""}`}>
      <dt className={strong ? "text-navy" : "text-taupe"}>{label}</dt>
      <dd
        className={`shrink-0 tabular-nums ${
          tone === "good" ? "text-success" : tone === "bad" ? "text-danger" : "text-navy"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
