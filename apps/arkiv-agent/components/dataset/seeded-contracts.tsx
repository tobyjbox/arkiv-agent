"use client";

import type { ContractRow } from "@arkiv-agent/catalogue";
import { useEffect, useState } from "react";
import { formatCount, middle } from "../../lib/format";
import { useNetHref } from "../shell/network-context";
import { CopyButton } from "../ui/copy-button";

type Page = { rows: ContractRow[]; offset: number; more: boolean };
export type ContractOptions = { chains: string[]; compilers: string[]; names: string[] };

/** Seeded verified contracts, filtered locally from the seed facet table (T06): chain, compiler, exact name. */
export function SeededContracts({ total, options }: { total: number; options: ContractOptions }) {
  const net = useNetHref();
  const [filter, setFilter] = useState({ chainid: "", compiler: "", name: "" });
  const [offset, setOffset] = useState(0);
  const [page, setPage] = useState<Page | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(Object.entries({ ...filter, offset: String(offset) }).filter(([, v]) => v));
    let isCurrent = true;
    setFailed(false);
    void fetch(net(`/api/seed/contracts?${q}`), { cache: "no-store" }).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((p: Page) => { if (isCurrent) setPage(p); }, () => { if (isCurrent) setFailed(true); });
    return () => { isCurrent = false; };
  }, [filter, offset]);

  const set = (k: keyof typeof filter) => (e: { target: { value: string } }) => { setOffset(0); setFilter((f) => ({ ...f, [k]: e.target.value })); };
  const field = "rounded-md border border-border bg-surface px-2 py-1.5 text-[14px]";
  return (
    <div className="space-y-3">
      <p className="caption text-text-tertiary">{formatCount(total)} verified contracts seeded at genesis. Filters read the local summary table; newest verified first.</p>
      <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => e.preventDefault()} aria-label="Filter verified contracts">
        <label className="flex flex-col gap-1 caption text-text-secondary">Chain
          <select className={field} value={filter.chainid} onChange={set("chainid")}><option value="">Any</option>{options.chains.map((c) => <option key={c} value={c}>{c}</option>)}</select>
        </label>
        <label className="flex flex-col gap-1 caption text-text-secondary">Compiler
          <input className={field} list="seeded-compilers" value={filter.compiler} onChange={set("compiler")} placeholder="0.8.30+commit.73712a01" />
          <datalist id="seeded-compilers">{options.compilers.map((c) => <option key={c} value={c} />)}</datalist>
        </label>
        <label className="flex flex-col gap-1 caption text-text-secondary">Contract name (exact)
          <input className={field} list="seeded-names" value={filter.name} onChange={set("name")} placeholder="Deposit" />
          <datalist id="seeded-names">{options.names.map((c) => <option key={c} value={c} />)}</datalist>
        </label>
      </form>
      {failed ? <p className="rounded-md px-4 py-2.5 tint-warn">The contract table could not be read.</p>
        : !page ? <p className="caption text-text-tertiary">reading contracts…</p>
        : !page.rows.length ? <p className="rounded-md bg-surface p-6 text-text-secondary">No seeded contracts match.</p>
        : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[14px]">
              <thead className="caption text-text-tertiary"><tr><th className="py-2 pr-4 font-normal">Name</th><th className="pr-4 font-normal">Chain</th><th className="pr-4 font-normal">Address</th><th className="pr-4 font-normal">Compiler</th><th className="font-normal">Verified</th></tr></thead>
              <tbody>
                {page.rows.map((r) => (
                  <tr key={r.key} className="border-t border-border">
                    <td className="py-2 pr-4">{r.name ?? "—"}</td>
                    <td className="pr-4 tabular-nums">{r.chainid ?? "—"}</td>
                    <td className="pr-4 font-mono">{r.address ? <span className="inline-flex items-center gap-1">{middle(r.address)}<CopyButton value={r.address} label="Copy address" /></span> : "—"}</td>
                    <td className="pr-4 font-mono text-[13px]">{r.compilerversion ?? "—"}</td>
                    <td className="tabular-nums">{r.verifiedat ? new Date(r.verifiedat * 1000).toISOString().slice(0, 10) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      {page && (page.offset > 0 || page.more) && (
        <div className="flex gap-3">
          <button type="button" className="caption underline disabled:opacity-50" disabled={page.offset === 0} onClick={() => setOffset(Math.max(0, page.offset - page.rows.length))}>Previous</button>
          <button type="button" className="caption underline disabled:opacity-50" disabled={!page.more} onClick={() => setOffset(page.offset + page.rows.length)}>Next</button>
        </div>
      )}
    </div>
  );
}
