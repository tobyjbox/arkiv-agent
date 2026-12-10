import { NETWORKS, type NetworkId } from "./network";

/** The data explorer's activity page for a network, or null where it isn't known to serve it (T03: Rabdi). */
export const dataExplorerActivity = (id: NetworkId) => (NETWORKS[id].dataExplorerUrl ? `${NETWORKS[id].dataExplorerUrl}/activity?chain=${id}` : null);
/** The data explorer running query `q`, or null (as above). */
export const dataExplorerQuery = (id: NetworkId, q: string) => (NETWORKS[id].dataExplorerUrl ? `${NETWORKS[id].dataExplorerUrl}/?q=${encodeURIComponent(q)}` : null);
export const blockExplorer = (id: NetworkId) => `${NETWORKS[id].explorerUrl}/`;

/**
 * The chain an SDK 0.8.1 snippet defines for a network, or undefined where the SDK ships its own
 * (Tiramisu only, so its snippet stays exactly as it was). Sorbet has none in any SDK (F21). An SDK 1.0
 * network's code is its own snippet (Rabdi), so it gets none here and its output is unchanged.
 */
export const snippetChain = (id: NetworkId) => {
  const { name, chainId, rpcUrl, nativeSymbol, sdk } = NETWORKS[id];
  return sdk !== "0.8" || id === "tiramisu" ? undefined : { name, chainId, rpcUrl, nativeSymbol };
};
