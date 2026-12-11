// The three link totals above the map (design/11 §5.3, QA T04 U7). On seeded data, record links are an
// estimate from a sample, and broken or cross-wallet links can't be checked: those say so on screen,
// never "~0" or "0" as if it were a finding.
import { formatCount } from "../../lib/format";

type Summary = { refs: number; implicit: number; broken: number; crossWallet: number; crossProject: number };
type Seeded = { traced: boolean; sampledRefs: boolean } | undefined;
export type LinkTile = { label: string; value: string; note: string; tip: string; tone?: string; isUnchecked?: boolean };

export const NOT_CHECKED = "Not checked";

export function linkTiles(s: Summary, seeded: Seeded): LinkTile[] {
  const refsTip = "Attributes whose value is another record's key. Arkiv has a key type for this, and no tool that shows it.";
  const brokenTip = "A live record whose link target has expired, was deleted, or was never on this chain.";
  const crossTip = "Links whose two ends have different owners: one wallet's data depending on another's.";
  if (!seeded) {
    return [
      { label: "Record links", value: formatCount(s.refs), note: `${formatCount(s.implicit)} stored as text, not as a key`, tip: refsTip },
      { label: "Broken links", value: formatCount(s.broken), note: "live records pointing at expired or missing ones", tip: brokenTip, tone: "text-danger" },
      { label: "Across wallets", value: formatCount(s.crossWallet), note: `${formatCount(s.crossProject)} cross between projects`, tip: crossTip },
    ];
  }
  const unchecked = "Can't be checked for seeded data";
  const why = " Seeded records are read from a sample of the summary, not followed one by one, so this isn't counted.";
  const refs: LinkTile = seeded.sampledRefs
    ? { label: "Record links", value: `~${formatCount(s.refs)}`, note: "estimated from a sample of seeded records", tip: `${refsTip} On seeded data this is estimated from a sample.` }
    : seeded.traced
      ? { label: "Record links", value: formatCount(s.refs), note: `${formatCount(s.implicit)} stored as text, not as a key`, tip: refsTip }
      : { label: "Record links", value: NOT_CHECKED, note: "links aren't traced on seeded data", tip: `${refsTip} Record links aren't traced on seeded data.`, isUnchecked: true };
  return [
    refs,
    { label: "Broken links", value: NOT_CHECKED, note: unchecked, tip: brokenTip + why, isUnchecked: true },
    { label: "Across wallets", value: NOT_CHECKED, note: unchecked, tip: crossTip + why, isUnchecked: true },
  ];
}
