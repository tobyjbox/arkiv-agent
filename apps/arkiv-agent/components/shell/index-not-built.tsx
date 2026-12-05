import { NETWORKS, type NetworkId } from "../../lib/network";

/** How long a first index takes, per network: only what has been measured (design/08 §2). */
const FIRST_RUN: Record<NetworkId, string> = {
  rabdi: "The first Rabdi run walks every block through the public endpoint and takes several hours.",
  tiramisu: "The first Tiramisu run replays Arkiv from block 1.",
};

/**
 * In the content area while the chosen network's index isn't built (T21 M2, design/08 §2): the top
 * bar and picker stay, so the user can switch to a network that is built.
 */
export function IndexNotBuilt({ network, isIncomplete }: { network: NetworkId; isIncomplete: boolean }) {
  const name = NETWORKS[network].name;
  return (
    <main id="main" className="mx-auto max-w-[720px] space-y-4 px-4 py-16 sm:px-6">
      <h1 className="text-[28px] font-semibold leading-[34px] tracking-[-0.015em]">The {name} index isn&apos;t built yet</h1>
      <p className="text-text-secondary">
        {isIncomplete
          ? `The ${name} index file is there, but the first pnpm index hasn't finished setting it up.`
          : `ArkivAgent reads ${name} through a local index, and there isn't one yet.`}{" "}
        Run the indexer in another terminal, then reload this page:
      </p>
      <pre className="rounded-md border border-border-subtle bg-canvas p-4 mono-sm text-text-primary"><code>pnpm index --network {network} --watch</code></pre>
      <p className="caption text-text-tertiary">
        {FIRST_RUN[network]} Pages work as soon as it has started; the catalogue fills in as records are decoded.
      </p>
    </main>
  );
}
