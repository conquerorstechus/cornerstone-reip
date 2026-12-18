import { cashDownYearlyRor } from "./format";
import type { LandParcel, Property } from "./types";

export const BOOK_HEADERS = [
  "type",
  "rank",
  "address",
  "city",
  "state",
  "zip",
  "beds",
  "baths",
  "sqft",
  "lotSqft",
  "acres",
  "yearBuilt",
  "ask",
  "offer",
  "rentMonthly",
  "taxMonthly",
  "hoaMonthly",
  "insuranceMonthly",
  "mortgageMonthly",
  "cashFlowMonthly",
  "yearlyRorPct",
  "flags",
  "zoning",
  "description",
];

function ror(cashFlow: number, price: number): string {
  if (!price) return "";
  return (cashDownYearlyRor({ cashFlowMonthly: cashFlow, purchasePrice: price }) * 100).toFixed(2);
}

export function propertyExportRow(p: Property): unknown[] {
  const price = p.offer || p.ask;
  return [
    p.homeKind ?? "sfh",
    p.rank ?? "",
    p.address,
    p.city,
    p.state,
    p.zip,
    p.beds,
    p.baths,
    p.sqft,
    p.lotSqft ?? "",
    "",
    p.yearBuilt,
    p.ask,
    p.offer,
    p.rent,
    p.taxMonthly,
    p.hoaMonthly,
    p.insuranceMonthly,
    p.mortgageMonthly,
    p.cashFlow,
    ror(p.cashFlow, price),
    (p.flags ?? []).join("; "),
    "",
    p.description,
  ];
}

export function landExportRow(l: LandParcel): unknown[] {
  const price = l.offer || l.asking;
  const cf = l.cashFlow ?? 0;
  return [
    "land",
    l.rank ?? "",
    l.address,
    l.city,
    "FL",
    l.zip,
    "",
    "",
    "",
    l.lotSqft ?? "",
    l.acres,
    "",
    l.asking,
    l.offer ?? l.asking,
    "",
    l.taxMonthly ?? "",
    l.hoaMonthly ?? "",
    l.insuranceMonthly ?? "",
    l.mortgageMonthly ?? "",
    cf,
    ror(cf, price),
    (l.flags ?? []).join("; "),
    l.zoning,
    l.thesis,
  ];
}
