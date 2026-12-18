import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BookDownload } from "../../components/BookDownload";
import { getViewer } from "../../lib/accounts";
import { usd } from "../../lib/format";

export const metadata: Metadata = { title: "Account" };

const INTEREST_LABEL: Record<string, string> = {
  sfh: "Single family",
  condo: "Condos",
  townhouse: "Townhomes",
  land: "Land",
};

export default async function AccountPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/account");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="eyebrow text-magenta">ACCOUNT</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy sm:text-3xl">{viewer.name}</h1>
      </div>

      <section className="card space-y-2 p-5">
        <p className="text-sm text-navy">{viewer.email}</p>
        <p className="text-sm text-navy">{viewer.phone}</p>
        {viewer.budget ? <p className="text-sm text-taupe">Budget {usd(viewer.budget)}</p> : null}
        {viewer.minCashFlow ? (
          <p className="text-sm text-taupe">Target cash flow {usd(viewer.minCashFlow)}/mo</p>
        ) : null}
        {viewer.interests.length ? (
          <p className="text-sm text-taupe">
            Looking at {viewer.interests.map((id) => INTEREST_LABEL[id] ?? id).join(", ")}
          </p>
        ) : null}
        <div className="flex flex-col gap-2 pt-3 sm:flex-row">
          <Link href="/saved" className="btn btn-secondary">
            Saved properties ({viewer.saved.length})
          </Link>
          {viewer.role === "admin" ? (
            <Link href="/admin" className="btn btn-primary">
              Open leads
            </Link>
          ) : null}
        </div>
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="text-xl font-semibold text-navy">Download the full book</h2>
        <p className="text-sm text-taupe">
          CSV and JSON include every ranked home and lot: price, rent, taxes, HOA, insurance, mortgage, cash flow, and return.
          The listings feed does not include street addresses — ask for one on any row and we send it. Figures are estimates at 7%, 30 years, 50% down.
        </p>
        <BookDownload signedIn layout="stack" />
      </section>
    </div>
  );
}
