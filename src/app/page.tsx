import { PicksBrowser } from "../components/PicksBrowser";
import { getViewer } from "../lib/accounts";
import { getDigest, getLand } from "../lib/data";
import { isDealView, PICKS_META, type DealView } from "../lib/picks";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const sp = await searchParams;
  const initial: DealView = isDealView(sp.view ?? "") ? (sp.view as DealView) : "condos";
  const [digest, land, viewer] = await Promise.all([getDigest(), getLand(), getViewer()]);
  const reveal = Boolean(viewer);
  const deals = reveal ? digest.deals : digest.deals.map((d) => ({ ...d, address: "" }));
  const lots = reveal ? land : land.map((l) => ({ ...l, address: "" }));
  const groups = {
    condos: deals.filter((d) => d.homeKind === PICKS_META.condos.homeKind),
    townhomes: deals.filter((d) => d.homeKind === PICKS_META.townhomes.homeKind),
    sfh: deals.filter((d) => (d.homeKind ?? "sfh") === PICKS_META.sfh.homeKind),
  };

  return <PicksBrowser groups={groups} land={lots} dateLabel={digest.date} initial={initial} viewer={viewer} />;
}
