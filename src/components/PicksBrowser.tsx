"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BookDownload } from "./BookDownload";
import { GetMoreInfoButton } from "./GetMoreInfoButton";
import { LandCard, lotSizeLabel } from "./LandCard";
import { ListHeader, PicksList } from "./PicksList";
import { SaveDealButton } from "./SaveDealButton";
import { WatchListForm } from "./WatchListForm";
import { monthly, usd } from "../lib/format";
import { LAND_ACCENT, PICKS_META, type DealView, type PicksKind } from "../lib/picks";
import type { LandParcel, Property } from "../lib/types";
import type { PublicViewer } from "../lib/viewer";

const ORDER: DealView[] = ["condos", "townhomes", "sfh", "land"];

const SHORT: Record<DealView, string> = {
  condos: "Condos",
  townhomes: "Townhomes",
  sfh: "Single family",
  land: "Land",
};

type HomeSort = "rank" | "price" | "rent" | "ror";
type LandSort = "rank" | "price" | "acres";

export function PicksBrowser({
  groups,
  land,
  dateLabel,
  initial,
  viewer,
}: {
  groups: Record<PicksKind, Property[]>;
  land: LandParcel[];
  dateLabel: string;
  initial: DealView;
  viewer: PublicViewer | null;
}) {
  const router = useRouter();
  const [kind, setKind] = useState<DealView>(initial);
  const [query, setQuery] = useState("");
  const [homeSort, setHomeSort] = useState<HomeSort>("rank");
  const [landSort, setLandSort] = useState<LandSort>("rank");

  function select(next: DealView) {
    setKind(next);
    router.replace(next === "condos" ? "/" : `/?view=${next}`, { scroll: false });
  }

  const count = (id: DealView) => (id === "land" ? (land?.length ?? 0) : (groups[id]?.length ?? 0));
  const accent = (id: DealView) => (id === "land" ? LAND_ACCENT : PICKS_META[id].accent);
  const savedIds = viewer?.saved.map((s) => s.id) ?? [];
  const saved = new Set(savedIds);

  const homes = kind === "land" ? [] : groups[kind];
  const filteredHomes = useMemo(
    () => sortHomes(filterHomes(homes, query), homeSort),
    [homes, query, homeSort],
  );
  const filteredLand = useMemo(
    () => sortLand(filterLand(land, query), landSort),
    [land, query, landSort],
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 xl:max-w-none">
      <div className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <p className="eyebrow text-magenta">FULL BOOK</p>
          <h1 className="mt-1 text-xl font-semibold text-navy sm:text-2xl">Every deal, ranked by cash flow</h1>
          <p className="mt-1 max-w-2xl text-sm text-taupe">
            {viewer
              ? "Save any row, or download the full spreadsheet of prices, rent, expenses, and cash flow."
              : "Create a free account to save properties and download the full ranked spreadsheet."}
          </p>
        </div>
        <BookDownload signedIn={Boolean(viewer)} />
      </div>

      <div className="sticky top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] z-20 -mx-4 bg-paper/95 px-4 py-2 backdrop-blur-md sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:bg-transparent lg:px-0 lg:py-0 lg:backdrop-blur-none">
        <div
          role="tablist"
          className="flex gap-1.5 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {ORDER.map((id) => {
            const selected = id === kind;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => select(id)}
                className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
                  selected ? "bg-navy text-white" : "bg-white text-taupe ring-1 ring-line hover:text-navy"
                }`}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: accent(id) }} aria-hidden />
                {SHORT[id]}
                <span className={selected ? "text-white/60" : "text-taupe-2"}>{count(id)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by city, ZIP, or flag"
          className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-blue sm:max-w-xs"
        />
        {kind === "land" ? (
          <select
            value={landSort}
            onChange={(e) => setLandSort(e.target.value as LandSort)}
            className="h-11 rounded-lg border border-line bg-white px-3 text-sm font-semibold text-navy outline-none focus:border-blue"
            aria-label="Sort land"
          >
            <option value="rank">Sort by cash flow rank</option>
            <option value="price">Sort by asking price</option>
            <option value="acres">Sort by lot size</option>
          </select>
        ) : (
          <select
            value={homeSort}
            onChange={(e) => setHomeSort(e.target.value as HomeSort)}
            className="h-11 rounded-lg border border-line bg-white px-3 text-sm font-semibold text-navy outline-none focus:border-blue"
            aria-label="Sort homes"
          >
            <option value="rank">Sort by cash flow rank</option>
            <option value="price">Sort by price</option>
            <option value="rent">Sort by rent</option>
            <option value="ror">Sort by yearly return</option>
          </select>
        )}
      </div>

      {kind === "land" ? (
        <section className="space-y-4">
          <ListHeader title="Land for sale" count={filteredLand.length} total={land.length} sub={dateLabel} />
          <div className="grid gap-4 md:grid-cols-2 xl:hidden">
            {filteredLand.map((parcel) => (
              <LandCard key={parcel.id} parcel={parcel} saved={saved.has(parcel.id)} />
            ))}
          </div>
          <div className="card hidden overflow-x-auto xl:block">
            <table className="w-full min-w-[48rem] text-left text-sm">
              <thead className="border-b border-line text-[11px] tracking-[0.14em] text-taupe uppercase">
                <tr>
                  <th className="px-3 py-3 font-bold">#</th>
                  <th className="px-3 py-3 font-bold">Lot</th>
                  <th className="px-3 py-3 font-bold">Asking</th>
                  <th className="px-3 py-3 font-bold">Per acre</th>
                  <th className="px-3 py-3 font-bold">Cash flow</th>
                  <th className="px-3 py-3 font-bold"> </th>
                </tr>
              </thead>
              <tbody>
                {filteredLand.map((parcel) => {
                  const cf = parcel.cashFlow ?? 0;
                  return (
                    <tr key={parcel.id} className="border-t border-line align-top">
                      <td className="px-3 py-3 font-display text-base font-semibold text-navy">{parcel.rank ?? "—"}</td>
                      <td className="px-3 py-3">
                        <div className="font-semibold text-navy">
                          {parcel.address ? <span className="block">{parcel.address}</span> : null}
                          {parcel.city}, FL {parcel.zip}
                        </div>
                        <div className="text-taupe">{lotSizeLabel(parcel)}</div>
                        <div className="text-xs text-taupe">
                          {parcel.zoning} · {parcel.floodZone}
                        </div>
                      </td>
                      <td className="px-3 py-3 font-semibold whitespace-nowrap text-navy">{usd(parcel.asking)}</td>
                      <td className="px-3 py-3 whitespace-nowrap text-navy">{usd(parcel.pricePerAcre)}</td>
                      <td className={`px-3 py-3 font-semibold whitespace-nowrap ${cf >= 0 ? "text-success" : "text-danger"}`}>
                        {monthly(cf)}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link href={`/land/${encodeURIComponent(parcel.id)}`} className="btn btn-secondary min-h-9 px-2.5 text-xs">
                            Models
                          </Link>
                          <SaveDealButton dealId={parcel.id} dealType="land" initialSaved={saved.has(parcel.id)} compact />
                          <GetMoreInfoButton dealId={parcel.id} dealType="land" label="Address" className="min-h-9 px-2.5 text-xs" />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {!filteredLand.length ? <p className="text-sm text-taupe">No lots match that filter.</p> : null}
        </section>
      ) : (
        <PicksList
          kind={kind}
          deals={filteredHomes}
          total={homes.length}
          dateLabel={dateLabel}
          savedIds={savedIds}
          minCashFlow={viewer?.minCashFlow}
        />
      )}

      <section className="card p-4 sm:p-6">
        <p className="eyebrow text-magenta">ALERTS</p>
        <h2 className="mt-1 text-xl font-semibold text-navy">Text me when cash flow clears my number</h2>
        <p className="mt-1 max-w-2xl text-sm text-taupe">
          Tell us the monthly cash flow you want. When a ranked deal beats it, we send the address to your phone and email.
        </p>
        <WatchListForm />
      </section>
    </div>
  );
}

function filterHomes(deals: Property[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return deals;
  return deals.filter((d) =>
    [d.city, d.state, d.zip, ...(d.flags ?? []), ...(d.tags ?? [])].join(" ").toLowerCase().includes(q),
  );
}

function sortHomes(deals: Property[], sort: HomeSort) {
  const rows = [...deals];
  if (sort === "price") rows.sort((a, b) => (a.offer || a.ask) - (b.offer || b.ask));
  else if (sort === "rent") rows.sort((a, b) => b.rent - a.rent);
  else if (sort === "ror") {
    const ror = (d: Property) => {
      const price = d.offer || d.ask;
      return price > 0 ? d.cashFlow / price : 0;
    };
    rows.sort((a, b) => ror(b) - ror(a));
  } else rows.sort((a, b) => (a.rank ?? 9999) - (b.rank ?? 9999));
  return rows;
}

function filterLand(rows: LandParcel[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter((d) => [d.city, d.zip, d.zoning, ...(d.flags ?? [])].join(" ").toLowerCase().includes(q));
}

function sortLand(rows: LandParcel[], sort: LandSort) {
  const next = [...rows];
  if (sort === "price") next.sort((a, b) => a.asking - b.asking);
  else if (sort === "acres") next.sort((a, b) => b.acres - a.acres);
  else next.sort((a, b) => (a.rank ?? 9999) - (b.rank ?? 9999));
  return next;
}
