import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DealCard } from "../../components/DealCard";
import { LandCard } from "../../components/LandCard";
import { ReviewShortlistButton } from "../../components/ReviewShortlistButton";
import { getViewer } from "../../lib/accounts";
import { getLand, getProperties } from "../../lib/data";

export const metadata: Metadata = { title: "Saved properties" };

export default async function SavedPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/saved");

  const [properties, land] = await Promise.all([getProperties(true), getLand(true)]);
  const order = new Map(viewer.saved.map((item, index) => [item.id, index]));
  const homes = properties
    .filter((p) => order.has(p.id))
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  const lots = land
    .filter((l) => order.has(l.id))
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  const found = homes.length + lots.length;
  const missing = viewer.saved.length - found;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow text-magenta">SHORTLIST</p>
          <h1 className="mt-1 text-2xl font-semibold text-navy sm:text-3xl">Saved properties</h1>
          <p className="mt-1 text-sm text-taupe">
            {found
              ? `${found} still in this week’s book.`
              : "Save a deal from the ranked list and it will stay here."}
            {missing > 0 ? ` ${missing} saved earlier ${missing === 1 ? "is" : "are"} no longer listed.` : ""}
          </p>
        </div>
        {found ? <ReviewShortlistButton /> : <Link href="/" className="btn btn-primary">Browse deals</Link>}
      </div>

      {homes.length ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-navy">Homes</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {homes.map((deal) => (
              <DealCard key={deal.id} deal={deal} saved meetsTarget={viewer.minCashFlow != null && deal.cashFlow >= viewer.minCashFlow} />
            ))}
          </div>
        </section>
      ) : null}

      {lots.length ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-navy">Land</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {lots.map((parcel) => (
              <LandCard key={parcel.id} parcel={parcel} saved />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
