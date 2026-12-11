"use client";

import type { RecordDetail } from "@arkiv-agent/db";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { formatCount } from "../../lib/format";
import { isSummary } from "../../lib/summary-copy";
import { NETWORKS } from "../../lib/network";
import { useNetHref, useNetwork } from "../shell/network-context";
import { SeededPayload } from "./seeded-payload";

const glmOf = (wei: string) => (Number(wei) / 1e18).toPrecision(4);
/** Expiries at or above 2^63 blocks are the node's "never" (u64 maximum): never shown as a rounded number. */
const NEVER = 2 ** 63;
/** A seeded record (T06): read from the node, no transaction, no expiry; its payload loads on demand. */
type Detail = RecordDetail & { seeded?: true; neverExpires?: boolean };

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(96px,130px)_minmax(0,1fr)] gap-3 border-t border-border-subtle py-1.5 first:border-t-0">
      <dt className="caption text-text-tertiary">{label}</dt>
      <dd className="mono-sm break-all">{children}</dd>
    </div>
  );
}
/** The current network's block explorer (design/08 §2 links table). */
function Tx({ hash }: { hash: string }) {
  const { id, name } = useNetwork();
  return <a href={`${NETWORKS[id].explorerUrl}/tx/${hash}`} target="_blank" rel="noreferrer" aria-label={`${hash} in the block explorer (${name})`} className="text-accent hover:underline">{hash}</a>;
}

/**
 * Everything the index holds about one record, in a panel beside the records table (A28): the record,
 * its attributes with types, the transaction that created it, and later changes. Text from the chain
 * is rendered as text. The panel takes the height it is given and scrolls inside it.
 */
export function RecordSummary({ recordKey, project = null, onClose, className = "" }: { recordKey: string; project?: string | null; onClose: () => void; className?: string }) {
  const net = useNetHref();
  const { id, name } = useNetwork();
  const heading = useRef<HTMLHeadingElement>(null);
  const [data, setData] = useState<Detail | null>(null);
  const [hasFailed, setFailed] = useState(false);

  useEffect(() => {
    // Focus follows the summary, so a screen reader hears which record opened.
    heading.current?.focus();
    const stop = new AbortController();
    fetch(net(`/api/records/${recordKey}`), { cache: "no-store", signal: stop.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Detail>) : Promise.reject(new Error(String(r.status)))))
      .then(setData)
      .catch(() => { if (!stop.signal.aborted) setFailed(true); });
    return () => stop.abort();
  }, [recordKey]);

  return (
    <section aria-labelledby="record-title" className={`overflow-y-auto rounded-sm border border-border-subtle bg-raised/40 text-text-primary ${className}`}>
      <div className="space-y-5 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="record-title" ref={heading} tabIndex={-1} className="text-[15px] font-semibold outline-none">Record summary</h2>
            <p className="mono-sm break-all text-text-secondary">{recordKey}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close the record summary" className="caption shrink-0 rounded-full border border-border-default px-3 py-1 text-text-secondary hover:text-text-primary">Close</button>
        </div>
        {hasFailed ? <p className="text-text-secondary">This record could not be read{isSummary(id) ? ` from the index or from ${name}` : " from the index"}.</p> : !data ? <p className="text-text-secondary" aria-busy="true">Reading the record…</p> : (
          <>
            {data.seeded ? (
              // design/11: seeded at genesis, so there is no transaction, fee or explorer link to show.
              <section>
                <h3 className="label text-text-tertiary">Origin</h3>
                <dl className="mt-1">
                  <Row label="Created"><span className="font-sans break-normal">At genesis (block 0)</span></Row>
                  <Row label="Transaction"><span className="font-sans break-normal text-text-secondary">None: seeded at genesis</span></Row>
                  <Row label="Fee"><span className="font-sans break-normal text-text-secondary">No fee: seeded at genesis</span></Row>
                </dl>
              </section>
            ) : (
            <section>
              <h3 className="label text-text-tertiary">Create transaction</h3>
              <dl className="mt-1">
                <Row label="Transaction"><Tx hash={data.createdTx} /></Row>
                <Row label="Block">{formatCount(data.createdAtBlock)}</Row>
                <Row label="Position in it">operation {data.createdOp}</Row>
                <Row label="Sent by">{data.createFee?.sender ?? data.creator}</Row>
                {data.createFee ? (
                  <>
                    <Row label="Fee">{glmOf(data.createFee.feeWei)} GLM</Row>
                    <Row label="Gas">{formatCount(data.createFee.gasUsed)} used at {formatCount(Number(data.createFee.gasPriceWei))} wei</Row>
                    <Row label="Calldata">{formatCount(data.createFee.calldataBytes)} bytes</Row>
                    <Row label="Records in it">{formatCount(data.createFee.creates)} created, {formatCount(data.createFee.updates)} updated</Row>
                  </>
                ) : <Row label="Fee and gas"><span className="font-sans text-text-secondary">Not sampled for this transaction. The explorer link above has them.</span></Row>}
              </dl>
            </section>
            )}
            <section>
              <h3 className="label text-text-tertiary">Record</h3>
              <dl className="mt-1">
                <Row label="Status">{data.status}</Row>
                <Row label="Owner">{data.owner}</Row>
                <Row label="Creator">{data.creator}</Row>
                {/* design/10 row 21: the wallet stays as it is; the inferred project name goes on its own line, marked. */}
                {project && <Row label="Project"><span className="font-sans">{project}</span></Row>}
                {data.neverExpires || data.expiresAt >= NEVER ? <Row label="Expires"><span className="font-sans break-normal">Never expires</span></Row> : <Row label="Expires at block">{formatCount(data.expiresAt)}</Row>}
                {!data.seeded && <Row label="Last change">block {formatCount(data.updatedAtBlock)}</Row>}
                {data.deletedAtBlock !== null && <Row label="Deleted at block">{formatCount(data.deletedAtBlock)}</Row>}
                <Row label="Content type">{data.contentType ?? "none"}</Row>
                {!data.seeded && <Row label="Payload">{data.payloadBytes === null ? "unknown size" : `${formatCount(data.payloadBytes)} bytes`}</Row>}
              </dl>
              {data.seeded && <><h3 className="label mt-3 text-text-tertiary">Payload</h3><SeededPayload recordKey={data.key} /></>}
              {data.payloadPreview && <pre className="mono-sm mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-all rounded-sm bg-raised p-3" aria-label="Start of the payload">{data.payloadPreview}</pre>}
              {data.payloadPreview && <p className="caption mt-1 text-text-tertiary">The index keeps the first 256 bytes of a payload.</p>}
            </section>
            <section>
              <h3 className="label text-text-tertiary">Attributes ({data.attributes.length})</h3>
              <dl className="mt-1">
                {data.attributes.map((a) => <Row key={a.name} label={`${a.name} · ${a.type}`}>{a.value}</Row>)}
              </dl>
            </section>
            {data.patches.length > 0 && (
              <section>
                <h3 className="label text-text-tertiary">Later changes ({data.patches.length})</h3>
                <dl className="mt-1">{data.patches.map((p) => <Row key={`${p.tx}-${p.op}`} label={`Block ${formatCount(p.block)}`}><Tx hash={p.tx} /></Row>)}</dl>
              </section>
            )}
          </>
        )}
      </div>
    </section>
  );
}
