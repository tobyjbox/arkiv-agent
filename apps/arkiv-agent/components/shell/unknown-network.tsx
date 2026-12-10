import { NETWORK_IDS, NETWORKS, onNetwork } from "../../lib/network";
import { networkList } from "../../lib/summary-copy";

/** `?network=foo`: no guess, no silent fallback (design/08 §1). React escapes `raw`; it never reaches an RPC URL. */
export function UnknownNetwork({ raw, path }: { raw: string; path: string }) {
  return (
    <main id="main" className="mx-auto max-w-[720px] space-y-4 px-4 py-16 sm:px-6">
      <h1 className="text-[28px] font-semibold leading-[34px] tracking-[-0.015em]">Unknown network</h1>
      <p className="text-text-secondary">
        ArkivAgent doesn&apos;t know a network called &lsquo;{raw}&rsquo;. It reads {networkList()}.
      </p>
      <div className="flex flex-wrap gap-3">
        {NETWORK_IDS.map((id, i) => (
          <a key={id} href={onNetwork(path, id)}
            className={`inline-flex h-10 items-center rounded-md px-4 font-medium ${i === 0 ? "bg-accent text-on-accent" : "border border-border-default text-text-primary"}`}>
            Open on {NETWORKS[id].name}
          </a>
        ))}
      </div>
    </main>
  );
}
