import { cashDownYearlyRor } from "./format";
import type { Property } from "./types";

export type CashFlowFigures = {
  rent: number;
  taxMonthly: number;
  hoaMonthly: number;
  insuranceMonthly: number;
  cashFlow: number;
  mortgageMonthly: number;
  ask: number;
  yieldPct: number;
  downPct?: number;
};

export type CashFlowBreakdown = CashFlowFigures & {
  reserveMonthly: number;
  rentAfterReserve: number;
  yearlyCashFlow: number;
};

export function figuresFromProperty(deal: Property): CashFlowFigures {
  const yieldPct =
    deal.netYieldPct ??
    cashDownYearlyRor({ cashFlowMonthly: deal.cashFlow, purchasePrice: deal.ask || deal.offer }) * 100;
  return {
    rent: deal.rent,
    taxMonthly: deal.taxMonthly,
    hoaMonthly: deal.hoaMonthly,
    insuranceMonthly: deal.insuranceMonthly,
    cashFlow: deal.cashFlow,
    mortgageMonthly: deal.mortgageMonthly,
    ask: deal.ask || deal.offer,
    yieldPct,
  };
}

/** Rebuild the displayed cash-flow math so the lines add up to the ranked figure. */
export function cashFlowBreakdown(figures: CashFlowFigures): CashFlowBreakdown {
  const costs = figures.taxMonthly + figures.hoaMonthly + figures.insuranceMonthly;
  const rentAfterReserve = figures.cashFlow + costs;
  const reserveMonthly = Math.max(0, Math.round(figures.rent - rentAfterReserve));
  return {
    ...figures,
    reserveMonthly,
    rentAfterReserve,
    yearlyCashFlow: figures.cashFlow * 12,
  };
}
