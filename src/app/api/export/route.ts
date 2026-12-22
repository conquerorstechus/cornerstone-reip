import { NextResponse } from "next/server";
import { getViewer } from "@/lib/accounts";
import { BOOK_HEADERS, landExportRow, propertyExportRow } from "@/lib/book-export";
import { toCsv } from "@/lib/csv";
import { getLand, getProperties } from "@/lib/data";
import { addLead } from "@/lib/leads-store";
import { leadWebhookUrl, postWebhook } from "@/lib/webhook";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const viewer = await getViewer();
  const url = new URL(req.url);
  if (!viewer) {
    return NextResponse.redirect(new URL("/login?next=/account", url));
  }

  const format = url.searchParams.get("format") === "json" ? "json" : "csv";
  const [properties, land] = await Promise.all([getProperties(true), getLand(true)]);
  const stamp = new Date().toISOString().slice(0, 10);
  const note = `${format.toUpperCase()} · ${properties.length} homes · ${land.length} lots`;

  const delivered = await postWebhook(leadWebhookUrl(), {
    action: "book_download",
    source: "account",
    requestedAt: new Date().toISOString(),
    name: viewer.name,
    email: viewer.email,
    phone: viewer.phone,
    format,
    homes: properties.length,
    lots: land.length,
  });
  await addLead({
    kind: "download",
    name: viewer.name,
    email: viewer.email,
    phone: viewer.phone,
    source: "account",
    delivered,
    userId: viewer.id,
    note,
  });

  if (format === "json") {
    const body = JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        disclaimer:
          "Estimates only. Mortgage modeled at 7%, 30 years, 50% down. Not an appraisal, offer, or financial advice.",
        properties,
        land,
      },
      null,
      2,
    );
    return new NextResponse(body, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="reip-deals-${stamp}.json"`,
        "Cache-Control": "private, no-store",
      },
    });
  }

  const csv = toCsv(BOOK_HEADERS, [
    ...properties.map(propertyExportRow),
    ...land.map(landExportRow),
  ]);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="reip-deals-${stamp}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
