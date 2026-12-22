import Link from "next/link";
import { GetMoreInfoButton } from "./GetMoreInfoButton";
import { SaveDealButton } from "./SaveDealButton";
import { monthly, truncateCopy, underwritingLine, usd } from "../lib/format";
import { LAND_ACCENT } from "../lib/picks";
import type { LandParcel } from "../lib/types";

export function lotSizeLabel(parcel: LandParcel) {
  if (parcel.acres > 0) return `${parcel.acres.toFixed(2)} acres`;
  if (parcel.lotSqft) return `${parcel.lotSqft.toLocaleString()} sqft`;
  return "Lot";
}

export function LandCard({ parcel, saved = false }: { parcel: LandParcel; saved?: boolean }) {
  const cf = parcel.cashFlow ?? 0;
  const size = lotSizeLabel(parcel);
  const flags = (parcel.flags ?? []).slice(0, 4);

  return (
    <article className="card flex h-full flex-col overflow-hidden">
      <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="eyebrow inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: LAND_ACCENT }} aria-hidden />
            Land
            {parcel.rank ? <span className="text-navy">#{parcel.rank}</span> : null}
          </span>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-navy">{size}</h3>
          {parcel.address ? <p className="mt-0.5 text-sm font-semibold text-navy">{parcel.address}</p> : null}
          <p className="mt-0.5 text-sm text-taupe">
            {parcel.city}, FL {parcel.zip}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-3 rounded-xl bg-paper px-4 py-3">
          <Stat label="Asking" value={usd(parcel.asking)} />
          <Stat label="Per acre" value={usd(parcel.pricePerAcre)} />
          <Stat label="Cash flow" value={monthly(cf)} tone={cf >= 0 ? "good" : "bad"} />
          <Stat label="Max units" value={String(parcel.maxUnits)} />
        </dl>

        <p className="text-xs leading-relaxed text-taupe">
          {parcel.zoning} · Flood {parcel.floodZone}
          {parcel.taxMonthly || parcel.mortgageMonthly ? ` · ${underwritingLine(parcel)}` : ""}
        </p>

        {flags.length ? (
          <div className="flex flex-wrap gap-1.5">
            {flags.map((flag) => (
              <span key={flag} className="rounded-full bg-paper px-2 py-0.5 text-[11px] font-semibold text-taupe ring-1 ring-line">
                {flag}
              </span>
            ))}
          </div>
        ) : null}

        {parcel.thesis ? <p className="text-sm leading-relaxed text-ink/80">{truncateCopy(parcel.thesis, 180)}</p> : null}

        <div className="mt-auto flex flex-col gap-2">
          <div className="flex gap-2">
            <Link href={`/land/${encodeURIComponent(parcel.id)}`} className="btn btn-secondary flex-1">
              See the models
            </Link>
            <SaveDealButton dealId={parcel.id} dealType="land" initialSaved={saved} />
          </div>
          {parcel.address ? null : (
            <GetMoreInfoButton dealId={parcel.id} dealType="land" className="w-full" />
          )}
        </div>
      </div>
    </article>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  return (
    <div className="min-w-0">
      <dt className="eyebrow">{label}</dt>
      <dd
        className={`mt-1 truncate font-display text-base font-semibold tabular-nums ${
          tone === "good" ? "text-success" : tone === "bad" ? "text-danger" : "text-navy"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
