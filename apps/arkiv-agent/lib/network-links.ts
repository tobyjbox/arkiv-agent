import { NETWORKS, type NetworkId } from "./network";

/** The data explorer's activity page for a network, or null where it isn't known to serve it (T03: Rabdi). */
export const dataExplorerActivity = (id: NetworkId) => (NETWORKS[id].dataExplorerUrl ? `${NETWORKS[id].dataExplorerUrl}/activity?chain=${id}` : null);
/** The data explorer running query `q`, or null (as above). */
export const dataExplorerQuery = (id: NetworkId, q: string) => (NETWORKS[id].dataExplorerUrl ? `${NETWORKS[id].dataExplorerUrl}/?q=${encodeURIComponent(q)}` : null);
export const blockExplorer = (id: NetworkId) => `${NETWORKS[id].explorerUrl}/`;
