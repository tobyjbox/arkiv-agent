// The dataset page's per-record button (QA T04 D5). A record seeded at genesis has no payload in the
// index, so its button says the payload comes with it (read from the node on demand).
export function openRecordLabel(isOpen: boolean, isSeededRecord: boolean): string {
  if (isOpen) return "Close record";
  return isSeededRecord ? "Open record and payload" : "Open record";
}
