import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LeadsAdmin } from "../../components/LeadsAdmin";
import { getViewer } from "../../lib/accounts";
import { listLeads } from "../../lib/leads-store";

export const metadata: Metadata = { title: "Leads" };

export default async function AdminPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/admin");
  if (viewer.role !== "admin") redirect("/");

  const leads = await listLeads();

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 xl:max-w-none">
      <div>
        <p className="eyebrow text-magenta">ADMIN</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy sm:text-3xl">Leads</h1>
        <p className="mt-1 max-w-2xl text-sm text-taupe">
          Address requests, mortgage quotes, new accounts, saved deals, shortlist reviews, cash-flow alerts, and book downloads.
        </p>
      </div>
      <LeadsAdmin leads={leads} />
    </div>
  );
}
