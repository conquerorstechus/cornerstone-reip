import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AddressViewNotice } from "../../../components/AddressViewNotice";
import { CashFlowTip } from "../../../components/CashFlowTip";
import { GetMoreInfoButton } from "../../../components/GetMoreInfoButton";
import { InvestmentModels } from "../../../components/InvestmentModels";
import { OsmMap } from "../../../components/OsmMap";
import { SaveDealButton } from "../../../components/SaveDealButton";
import { assetClassFromHomeKind, getAppreciationProfile } from "../../../lib/appreciation";
import { getViewer } from "../../../lib/accounts";
import { areaBySlug, propertyById } from "../../../lib/data";
import { figuresFromProperty } from "../../../lib/cashflow-breakdown";
import { listingHeadline, monthly, usd } from "../../../lib/format";
import { KIND_STYLE, picksPathForHomeKind } from "../../../lib/picks";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const p = await propertyById(id);
  if (!p) return {};

  const kind = KIND_STYLE[p.homeKind ?? "sfh"]?.label ?? "Home";
  const headline = listingHeadline(p);
  const title = `${headline} · ${kind}`;
  const description = `${kind} in ${p.city}, ${p.state} ${p.zip}. Asking ${usd(p.ask)}. Estimated cash flow ${monthly(p.cashFlow)}. Address on request.`;

  return {
    title: headline,
    description,
    openGraph: {
      title: `${title} · REIP`,
      description,
      url: `/properties/${p.id}`,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} · REIP`,
      description,
    },
  };
}

export default async function PropertyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const viewer = await getViewer();
  const p = await propertyById(id, Boolean(viewer));
  if (!p) notFound();

  const area = areaBySlug(p.areaSlug);
  const kind = p.homeKind ?? "sfh";
  const style = KIND_STYLE[kind];
  const profile = getAppreciationProfile(assetClassFromHomeKind(kind));
  const carrying = p.taxMonthly + p.hoaMonthly + p.insuranceMonthly;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <Link
        href={picksPathForHomeKind(kind)}
        className="inline-block text-sm font-semibold text-blue hover:underline"
      >
        ← Back to {style.plural.toLowerCase()}
      </Link>

      <article className="card space-y-5 p-4 sm:p-6">
        <div>
          <div className="flex items-center justify-between gap-3">
            <span className="eyebrow inline-flex items-center gap-2">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: style.accent }}
                aria-hidden
              />
              {style.label}
            </span>
            {p.rank ? <span className="eyebrow">#{p.rank}</span> : null}
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-navy sm:text-3xl">
            {p.beds} bd · {p.baths} ba · {p.sqft.toLocaleString()} sqft
          </h1>
          {viewer && p.address ? <p className="mt-1 text-base font-semibold text-navy">{p.address}</p> : null}
          {viewer && p.address ? <AddressViewNotice dealId={p.id} dealType="property" /> : null}
          <p className="mt-1 text-sm text-taupe">
            {p.city}, {p.state} {p.zip}
            {area ? (
              <>
                {" · "}
                <Link href={`/areas/${area.slug}`} className="font-semibold text-blue hover:underline">
                  {area.name}
                </Link>
              </>
            ) : null}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <HeaderStat label="Price" value={usd(p.offer || p.ask)} />
          <HeaderStat label="Rent" value={p.rent > 0 ? monthly(p.rent) : "n/a"} />
          <HeaderStat label="Costs" value={monthly(carrying)} hint="Tax, HOA, insurance" />
          <HeaderStat
            label="Cash flow"
            value={
              <CashFlowTip kind="cashFlow" figures={figuresFromProperty(p)}>
                {monthly(p.cashFlow)}
              </CashFlowTip>
            }
            tone={p.cashFlow >= 0 ? "good" : "bad"}
          />
        </dl>

        <p className="text-sm text-taupe">
          Asking {usd(p.ask)} · Built {p.yearBuilt}
          {p.lotSqft ? ` · ${p.lotSqft.toLocaleString()} sqft lot` : ""} · Mortgage{" "}
          {monthly(p.mortgageMonthly)} at 50% down
        </p>

        {p.description ? (
          <p className="text-sm leading-relaxed text-ink/80">{p.description}</p>
        ) : null}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {viewer && p.address ? null : (
            <GetMoreInfoButton dealId={p.id} dealType="property" className="w-full sm:w-auto" />
          )}
          <SaveDealButton
            dealId={p.id}
            dealType="property"
            initialSaved={viewer?.saved.some((s) => s.id === p.id) ?? false}
          />
        </div>
      </article>

      <InvestmentModels
        profile={profile}
        financials={{
          purchasePrice: p.offer || p.ask,
          rentMonthly: p.rent,
          taxMonthly: p.taxMonthly,
          hoaMonthly: p.hoaMonthly,
          insuranceMonthly: p.insuranceMonthly,
          cashFlowMonthly: p.cashFlow,
          netYieldPct: p.netYieldPct,
          askPrice: p.ask,
        }}
      />

      {area ? (
        <OsmMap lat={area.lat} lng={area.lng} zoom={12} label={`${area.name} · Greater Tampa`} />
      ) : null}
    </div>
  );
}

function HeaderStat({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: "good" | "bad";
}) {
  return (
    <div className="rounded-xl bg-paper px-3 py-3">
      <dt className="eyebrow">{label}</dt>
      <dd
        className={`mt-1 font-display text-lg font-semibold tabular-nums ${
          tone === "good" ? "text-success" : tone === "bad" ? "text-danger" : "text-navy"
        }`}
      >
        {value}
      </dd>
      {hint ? <p className="mt-0.5 text-[11px] text-taupe">{hint}</p> : null}
    </div>
  );
}
