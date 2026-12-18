import { Download } from "lucide-react";
import Link from "next/link";

export function BookDownload({
  signedIn,
  layout = "row",
}: {
  signedIn: boolean;
  layout?: "row" | "stack";
}) {
  if (!signedIn) {
    return (
      <Link href="/signup?next=/account" className="btn btn-secondary w-full sm:w-auto">
        <Download size={16} strokeWidth={1.75} className="mr-1.5" aria-hidden />
        Create account to download
      </Link>
    );
  }

  const cls = layout === "stack" ? "flex flex-col gap-2 sm:flex-row" : "flex flex-wrap gap-2";
  return (
    <div className={cls}>
      <a href="/api/export?format=csv" className="btn btn-secondary">
        <Download size={16} strokeWidth={1.75} className="mr-1.5" aria-hidden />
        Download CSV
      </a>
      <a href="/api/export?format=json" className="btn btn-secondary">
        Download JSON
      </a>
    </div>
  );
}
