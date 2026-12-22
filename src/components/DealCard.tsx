import Link from "next/link";
import type { ReactNode } from "react";
import { CashFlowTip } from "./CashFlowTip";
import { GetMoreInfoButton } from "./GetMoreInfoButton";
import { SaveDealButton } from "./SaveDealButton";
import { figuresFromProperty } from "../lib/cashflow-breakdown";
import { cashDownYearlyRor, monthly, pct, truncateCopy, underwritingLine, usd } from "../lib/format";
import { KIND_STYLE } from "../lib/picks";
import type { Property } from "../lib/types";

export function DealCard({
  deal,
  saved = false,
  meetsTarget = false,
  compact = false,
}: {
  deal: Property;
  saved?: boolean;
  meetsTarget?: boolean;
  compact?: boolean;
}) {
  const kind = deal.homeKind ?? "sfh";
  const style = KIND_STYLE[kind];
  const purchase = deal.offer || deal.ask;
  const yearlyRor =
    deal.netYieldPct ??
    cashDownYearlyRor({ cashFlowMonthly: deal.cashFlow, purchasePrice: purchase }) * 100;
  const figures = figuresFromProperty(deal);
  const modelsHref = `/properties/${encodeURIComponent(deal.id)}`;
  const flags = (deal.flags ?? []).slice(0, 4);

  return (
    <article className="card flex h-full flex-col overflow-hidden">
      <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="eyebrow inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: style.accent }} aria-hidden />
            {style.label}
            {deal.rank ? <span className="text-navy">#{deal.rank}</span> : null}
          </span>
          {meetsTarget ? <span className="text-[11px] font-bold tracking-wide text-success uppercase">Meets target</span> : null}
        </div>

        <div>
          <h3 className="text-lg font-semibold text-navy">
            {deal.beds} bd · {deal.baths} ba · {deal.sqft.toLocaleString()} sqft
          </h3>
          {deal.address ? <p className="mt-0.5 text-sm font-semibold text-navy">{deal.address}</p> : null}
          <p className="mt-0.5 text-sm text-taupe">
            {deal.city}, {deal.state} {deal.zip}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-3 rounded-xl bg-paper px-4 py-3">
          <Stat label="Price" value={usd(purchase)} />
          <Stat label="Rent" value={deal.rent > 0 ? monthly(deal.rent) : "n/a"} />
          <Stat
            label="Cash flow"
            value={
              <CashFlowTip kind="cashFlow" figures={figures}>
                {monthly(deal.cashFlow)}
              </CashFlowTip>
            }
            tone={deal.cashFlow >= 0 ? "good" : "bad"}
          />
          <Stat
            label="Net yield"
            value={
              <CashFlowTip kind="yield" figures={figures}>
                {pct(yearlyRor, 1)}
              </CashFlowTip>
            }
            tone={yearlyRor >= 0 ? "good" : "bad"}
          />
        </dl>

        <p className="text-xs leading-relaxed text-taupe">{underwritingLine(deal)}</p>
        {deal.ask && deal.offer && deal.ask !== deal.offer ? (
          <p className="text-xs text-taupe">Ask {usd(deal.ask)} · Offer used {usd(deal.offer)}</p>
        ) : null}

        {flags.length ? (
          <div className="flex flex-wrap gap-1.5">
            {flags.map((flag) => (
              <span key={flag} className="rounded-full bg-paper px-2 py-0.5 text-[11px] font-semibold text-taupe ring-1 ring-line">
                {flag}
              </span>
            ))}
          </div>
        ) : null}

        {!compact && deal.description ? (
          <p className="text-sm leading-relaxed text-ink/80">{truncateCopy(deal.description, 180)}</p>
        ) : null}

        <div className="mt-auto flex flex-col gap-2">
          <div className="flex gap-2">
            <Link href={modelsHref} className="btn btn-secondary flex-1">
              See the models
            </Link>
            <SaveDealButton dealId={deal.id} dealType="property" initialSaved={saved} />
          </div>
          {deal.address ? null : (
            <GetMoreInfoButton dealId={deal.id} dealType="property" className="w-full" />
          )}
        </div>
      </div>
    </article>
  );
}

function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: "good" | "bad" }) {
  return (
    <div className="min-w-0">
      <dt className="eyebrow">{label}</dt>
      <dd
        className={`mt-1 font-display text-base font-semibold tabular-nums ${
          tone === "good" ? "text-success" : tone === "bad" ? "text-danger" : "text-navy"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
