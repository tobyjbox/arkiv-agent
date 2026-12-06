"use client";

import type { Decode } from "@arkiv-agent/decode";
import { useMemo, useState } from "react";
import { decodeText } from "../../lib/decode-names";
import { middle } from "../../lib/format";
import type { ProjectName } from "../../lib/project-name";
import { NetAnchor } from "../shell/network-context";
import { WriterGroups } from "./writer-groups";

/** What projects chose in common: attribute names and their types, and whole record shapes. */
export function PatternsSection({ decode, names, onSelect }: { decode: Decode; names: ReadonlyMap<string, ProjectName>; onSelect: (id: string) => void }) {
  // A project by its name: `≈ Lookout` for an inferred one (design/10 row 19), else the label or short wallet.
  const label = (id: string) => { const l = id.slice(id.indexOf(":") + 1); return decodeText(names, id, id.startsWith("creator:") ? middle(l) : l); };
  const [mode, setMode] = useState<"shape" | "writer">("shape");
  const shapes = useMemo(() => decode.sharedShapes.slice(0, 8), [decode.sharedShapes]);
  const writerScope = useMemo(() => ({ datasetIds: new Set(shapes.flatMap((shape) => shape.datasets)) }), [shapes]);
  const datasetNames = useMemo(() => mode === "writer" ? new Map(decode.projects.flatMap((project) => project.datasets.map((dataset) => [dataset.id, dataset.name]))) : null,
    [decode.projects, mode]);
  const conflicts = decode.conventions.filter((c) => c.types.length > 1).length;
  return (
    <section aria-labelledby="patterns" className="space-y-3">
      <div>
        <h2 id="patterns" className="text-[20px] font-semibold">Patterns between projects</h2>
        <p className="text-text-secondary">Nobody set a standard, yet projects converge on the same attribute names. {conflicts} of the top {decode.conventions.length} names are typed differently by different projects, which breaks any query written across them.</p>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {/* Shown second: the shapes come first. */}
        <div className="order-2 overflow-x-auto rounded-md border border-border-subtle bg-surface">
          <table className="w-full text-left">
            <caption className="label px-4 pt-3 text-left text-text-tertiary">Attribute names used by the most projects</caption>
            <thead className="caption text-text-tertiary"><tr className="border-b border-border-subtle"><th scope="col" className="px-4 py-2 font-medium">Attribute</th><th scope="col" className="px-3 py-2 text-right font-medium">Projects</th><th scope="col" className="px-3 py-2 font-medium">Typed as</th></tr></thead>
            <tbody>
              {decode.conventions.slice(0, 16).map((c) => (
                <tr key={c.name} className="border-b border-border-subtle last:border-0">
                  <td className="mono-sm px-4 py-1.5">{c.name}</td>
                  <td className="px-3 py-1.5 text-right" style={{ fontVariantNumeric: "tabular-nums" }}>{c.projects}</td>
                  <td className="px-3 py-1.5 caption">
                    {c.types.map((t) => <span key={t.type} className="mr-2 font-mono text-text-secondary">{t.type}<span className="text-text-tertiary"> ×{t.projects}</span></span>)}
                    {c.types.length > 1 && <span className="rounded-sm px-1.5 py-0.5 tint-warn">type conflict</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <section aria-labelledby="shared-shapes" className="order-1 min-w-0 rounded-md border border-border-subtle bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="shared-shapes" className="label text-text-tertiary">Record shapes found under more than one project</h3>
            <div role="group" aria-label="Group shared shapes" className="flex shrink-0 overflow-hidden rounded-full border border-border-default bg-overlay caption">
              {(["shape", "writer"] as const).map((value) => (
                <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)}
                  className={`min-h-11 px-3 py-1 min-[400px]:min-h-9 ${mode === value ? "bg-accent-fill text-on-accent" : "text-text-secondary hover:text-text-primary"}`}>
                  {value === "shape" ? "By shape" : "By writer"}
                </button>
              ))}
            </div>
          </div>
          {shapes.length === 0 ? <p className="mt-2 text-text-secondary">None in the current catalogue.</p> : mode === "writer" ? (
            <>
              <p className="caption mt-2 text-text-tertiary">These shared shapes grouped by creator wallet and schema namespace.</p>
              <WriterGroups indexedBlock={decode.indexedBlock} scope={writerScope} noun="project label" renderProject={({ id, datasets }) => (
                <li key={id} className="space-y-0.5 px-1">
                  <button type="button" onClick={() => onSelect(id)} className="mono-sm break-words text-left text-ai hover:underline">{label(id)}</button>
                  <ul className="space-y-0.5 pb-1 pl-3 caption text-text-secondary">
                    {datasets.map((dataset) => <li key={dataset}><NetAnchor href={`/catalogue/${dataset}`} className="break-words hover:text-text-primary hover:underline">{datasetNames?.get(dataset) ?? dataset}</NetAnchor></li>)}
                  </ul>
                </li>
              )} />
            </>
          ) : (
            <>
              <ul className="mt-2 space-y-3">
                {shapes.map((s) => (
                  <li key={s.fields.join()}>
                    <div>{s.projects.map((p) => <button key={p} type="button" onClick={() => onSelect(p)} className="mono-sm mr-2 text-ai hover:underline">{label(p)}</button>)}</div>
                    <div className="caption font-mono text-text-tertiary">{s.fields.slice(0, 8).join("  ")}{s.fields.length > 8 ? `  +${s.fields.length - 8}` : ""}</div>
                  </li>
                ))}
              </ul>
              <p className="caption mt-3 text-text-tertiary">The same shape under two labels usually means a shared template, a fork, or one team with a test and a live label.</p>
            </>
          )}
        </section>
      </div>
    </section>
  );
}
