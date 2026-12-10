// Sorbet-style networks in summary form (design/11): most records were seeded at genesis, with no
// events, so pages say what they show. Keyed on the `genesisSeeded` flag, never on a network's name.
// No counts here: the seeded summary (T06) supplies them once it exists; until then copy names none.
import { NETWORK_IDS, NETWORKS, type NetworkId } from "./network";

/** Whether a network's pages are in summary form (design/11 §1: the "summary" tag). */
export const isSummary = (id: NetworkId) => NETWORKS[id].genesisSeeded;

/** "Rabdi, Tiramisu and Sorbet", in menu order (footer, unknown-network notice). */
export function networkList(ids: readonly NetworkId[] = NETWORK_IDS): string {
  const names = ids.map((id) => NETWORKS[id].name);
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/**
 * The picker's second line on a summary network (design/11 §1). The seeded summary isn't built yet
 * (T06), so a live index reads "Live · summary not built"; any other state (not built, loading,
 * an error) is the events index's own and stays as it is.
 */
export const summaryPickerStatus = (line: string) => (line.startsWith("Live ·") ? "Live · summary not built" : line);

/** design/11 §5 "Summary missing, events present": the source strip, warn tint. */
export const SEEDED_MISSING = {
  title: "Seeded data isn't loaded yet.",
  body: "Only records written since genesis are shown. Records seeded at genesis appear once the summary import has run.",
  short: "Seeded data isn't loaded yet · written records only",
} as const;

/** The catalogue's empty state on a summary network: written datasets only, never "nothing on Arkiv". */
export const SEEDED_EMPTY_CATALOGUE = "No written datasets to show. Records seeded at genesis appear once the summary import has run.";

/** Ask's slow-run line on a summary network (design/11 Ask), from 3 s. */
export const stillSearching = (name: string) => `Still searching all of ${name}'s records…`;

/** design/11 Ask, gateway timeout (F22): what to change before retrying. */
export const gatewayTimeoutHint = (id: NetworkId) =>
  isSummary(id)
    ? "It searches every record on the node. Add a filter on an indexed number, such as chainid or blocknumber, and try again."
    : "Add a filter on an indexed attribute and try again.";
