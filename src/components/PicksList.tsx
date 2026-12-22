import Link from "next/link";
import { CashFlowTip } from "./CashFlowTip";
import { DealCard } from "./DealCard";
import { GetMoreInfoButton } from "./GetMoreInfoButton";
import { SaveDealButton } from "./SaveDealButton";
import { figuresFromProperty } from "../lib/cashflow-breakdown";
import { cashDownYearlyRor, monthly, pct, underwritingLine, usd } from "../lib/format";
import type { Property } from "../lib/types";
import type { PicksKind } from "../lib/picks";
import { PICKS_META } from "../lib/picks";

export function PicksList({
  kind,
  deals,
  total,
  dateLabel,
  savedIds,
  minCashFlow,
  range,
}: {
  kind: PicksKind;
  deals: Property[];
  total: number;
  dateLabel: string;
  savedIds: string[];
  minCashFlow?: number;
  range?: string;
}) {
  const meta = PICKS_META[kind];
  const saved = new Set(savedIds);

  return (
    <section className="space-y-4">
      <ListHeader
        title={meta.title}
        count={deals.length}
        total={total}
        sub={dateLabel}
        range={range}
      />

      <div className="grid gap-4 md:grid-cols-2 xl:hidden">
        {deals.map((d) => (
          <DealCard
            key={d.id}
            deal={d}
            saved={saved.has(d.id)}
            meetsTarget={minCashFlow != null && d.cashFlow >= minCashFlow}
          />
        ))}
      </div>

      <div className="card hidden overflow-x-auto xl:block">
        <table className="w-full min-w-[52rem] text-left text-sm">
          <thead className="sticky top-0 bg-white text-[11px] tracking-[0.14em] text-taupe uppercase">
            <tr className="border-b border-line">
              <th className="px-3 py-3 font-bold">#</th>
              <th className="px-3 py-3 font-bold">Deal</th>
              <th className="px-3 py-3 font-bold">Price</th>
              <th className="px-3 py-3 font-bold">Rent</th>
              <th className="px-3 py-3 font-bold">Cash flow</th>
              <th className="px-3 py-3 font-bold">Yield</th>
              <th className="px-3 py-3 font-bold"> </th>
            </tr>
          </thead>
          <tbody>
            {deals.map((d) => {
              const purchase = d.offer || d.ask;
              const ror =
                d.netYieldPct ??
                cashDownYearlyRor({ cashFlowMonthly: d.cashFlow, purchasePrice: purchase }) * 100;
              const figures = figuresFromProperty(d);
              return (
                <tr key={d.id} className="border-t border-line align-top">
                  <td className="px-3 py-3 font-display text-base font-semibold text-navy">{d.rank ?? "—"}</td>
                  <td className="px-3 py-3">
                    <div className="font-semibold text-navy">
                      {d.address ? <span className="block">{d.address}</span> : null}
                      {d.city}, {d.state} {d.zip}
                      {minCashFlow != null && d.cashFlow >= minCashFlow ? (
                        <span className="ml-2 text-[11px] font-bold tracking-wide text-success uppercase">Target</span>
                      ) : null}
                    </div>
                    <div className="text-taupe">
                      {d.beds} bd · {d.baths} ba · {d.sqft.toLocaleString()} sf
                    </div>
                    <div className="mt-0.5 max-w-md text-xs leading-relaxed text-taupe">{underwritingLine(d)}</div>
                  </td>
                  <td className="px-3 py-3 font-semibold whitespace-nowrap text-navy">{usd(purchase)}</td>
                  <td className="px-3 py-3 whitespace-nowrap text-navy">{d.rent > 0 ? monthly(d.rent) : "n/a"}</td>
                  <td className={`px-3 py-3 font-semibold whitespace-nowrap ${d.cashFlow >= 0 ? "text-success" : "text-danger"}`}>
                    <CashFlowTip kind="cashFlow" figures={figures}>
                      {monthly(d.cashFlow)}
                    </CashFlowTip>
                  </td>
                  <td className={`px-3 py-3 font-semibold whitespace-nowrap ${ror >= 0 ? "text-success" : "text-danger"}`}>
                    <CashFlowTip kind="yield" figures={figures}>
                      {pct(ror, 1)}
                    </CashFlowTip>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link href={`/properties/${encodeURIComponent(d.id)}`} className="btn btn-secondary min-h-9 px-2.5 text-xs">
                        Models
                      </Link>
                      <SaveDealButton dealId={d.id} dealType="property" initialSaved={saved.has(d.id)} compact />
                      {d.address ? null : (
                        <GetMoreInfoButton dealId={d.id} dealType="property" label="Address" className="min-h-9 px-2.5 text-xs" />
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {!deals.length ? <p className="text-sm text-taupe">No deals match that filter.</p> : null}
      <p className="text-xs text-taupe">
        Rank follows this week’s net yield inside this property type. Tap cash flow or yield to see the math. The mortgage is left out, and the mortgage line is modeled at 7%, 30 years, 50% down.
        {deals.some((d) => d.address)
          ? "Street addresses are shown because you are signed in."
          : "Street addresses are sent when you ask for one."}
      </p>
    </section>
  );
}

export function ListHeader({
  title,
  count,
  total,
  sub,
  range,
}: {
  title: string;
  count: number;
  total?: number;
  sub?: string;
  range?: string;
}) {
  const filtered = total != null && total !== count;
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 className="text-2xl font-semibold text-navy">{title}</h2>
      <p className="text-sm text-taupe">
        {range ?? (filtered ? `${count} of ${total}` : `All ${count}`)}
        {sub ? ` · ${sub}` : ""}
      </p>
    </div>
  );
}
