/** What a tab's loading state says (T26, A27): what is loading and on which network, in plain words. */
export type LoadingPage = "page" | "catalogue" | "dataset" | "insights" | "financials" | "ask" | "decode";
export type LoadingCopy = { line: string; slow: string };

/** Past this, the loading state adds a progress sweep and says it is still working. */
export const SLOW_AFTER_MS = 1_500;

export function loadingCopy(page: LoadingPage, network: string): LoadingCopy {
  const n = network;
  switch (page) {
    case "catalogue": return { line: `Loading the ${n} catalogue`, slow: `Still working: the catalogue reads every dataset on ${n}, which can take a few seconds.` };
    case "dataset": return { line: `Loading this dataset on ${n}`, slow: `Still working: reading its records from the ${n} index.` };
    case "insights": return { line: `Loading ${n} insights`, slow: `Still working: reading activity and retention from the ${n} index.` };
    case "financials": return { line: `Loading ${n} financials`, slow: `Still working: reading observed fees and the GLM price for ${n}.` };
    case "ask": return { line: `Loading Ask Arkiv on ${n}`, slow: `Still working: reading the ${n} datasets Ask can search.` };
    case "decode": return { line: `Loading Arkiv-Decode on ${n}`, slow: `Still working: reading what Arkiv-Decode inferred from the ${n} index.` };
    case "page": return { line: `Loading the page on ${n}`, slow: `Still working: reading the ${n} index.` };
  }
}
