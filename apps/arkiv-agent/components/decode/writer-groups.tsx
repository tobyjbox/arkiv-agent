"use client";

import type { DecodeWriterGroup } from "@arkiv-agent/decode";
import { ChevronDown } from "lucide-react";
import { type ReactNode, useEffect, useId, useMemo, useState } from "react";
import { selectWriterGroups, type WriterScope } from "../../lib/decode-writers";
import { formatCount, middle } from "../../lib/format";
import { useNetHref } from "../shell/network-context";

type Project = DecodeWriterGroup["projects"][number];
type RenderProject = (project: Project) => ReactNode;
const GROUPS_PER_PAGE = 20;

type Response = { groups: DecodeWriterGroup[] | null };
// Share a request between the picker and Shared Shapes, with one entry per network URL.
const requests = new Map<string, { indexedBlock: number; promise: Promise<Response> }>();

function readGroups(url: string, indexedBlock: number): Promise<Response> {
  const cached = requests.get(url);
  if (cached?.indexedBlock === indexedBlock) return cached.promise;
  const promise = fetch(url).then(async (response): Promise<Response> => {
    if (!response.ok) throw new Error("Writer groups unavailable");
    const result = await response.json() as Response;
    if (result.groups === null && requests.get(url)?.promise === promise) requests.delete(url);
    return result;
  }).catch((error: unknown) => {
    if (requests.get(url)?.promise === promise) requests.delete(url);
    throw error;
  });
  requests.set(url, { indexedBlock, promise });
  return promise;
}

function WriterGroup({ group, noun, renderProject }: { group: DecodeWriterGroup; noun: string; renderProject: RenderProject }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const count = group.projects.length;
  return (
    <li className="rounded-md border border-border-subtle">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-raised">
        <ChevronDown aria-hidden size={14} className={`shrink-0 text-text-tertiary ${open ? "" : "-rotate-90"}`} />
        <span className="min-w-0 flex-1">
          <span className="block break-words text-[14px] font-medium text-text-primary">{group.namespace ?? "No schema namespace"}</span>
          <span className="block font-mono caption text-text-tertiary" title={group.writer}>{middle(group.writer)}</span>
        </span>
        <span className="shrink-0 caption tabular-nums text-text-secondary">{formatCount(count)} {noun}{count === 1 ? "" : "s"}</span>
      </button>
      <ul id={id} hidden={!open} className="space-y-1 border-t border-border-subtle p-2">
        {open && group.projects.map(renderProject)}
      </ul>
    </li>
  );
}

export function WriterGroups({ indexedBlock, scope, noun, renderProject }: { indexedBlock: number; scope: WriterScope; noun: string; renderProject: RenderProject }) {
  const net = useNetHref();
  const url = net("/api/decode/writers");
  const [visible, setVisible] = useState(GROUPS_PER_PAGE);
  const [loaded, setLoaded] = useState<{ url: string; result: Response | "error" }>();
  const result = loaded?.url === url ? loaded.result : undefined;
  const groups = useMemo(() => result && result !== "error" && result.groups ? selectWriterGroups(result.groups, scope) : [], [result, scope]);
  useEffect(() => {
    let active = true;
    void readGroups(url, indexedBlock).then((result) => { if (active) setLoaded({ url, result }); })
      .catch(() => { if (active) setLoaded({ url, result: "error" }); });
    return () => { active = false; };
  }, [url, indexedBlock]);
  if (!result) return <p role="status" className="mt-3 text-text-secondary">Loading writer groups…</p>;
  if (result === "error") return <p role="status" className="mt-3 text-text-secondary">Writer groups could not load. Try opening By writer again.</p>;
  if (!result.groups) return <p className="mt-3 text-text-secondary">Writer groups will appear after the indexer refreshes Decode.</p>;
  if (!groups.length) return <p className="mt-3 text-text-secondary">No writer groups in this view.</p>;
  return (
    <div className="mt-3 space-y-2">
      <ul className="space-y-2">
        {groups.slice(0, visible).map((group) => (
          <WriterGroup key={`${group.writer}:${group.namespace ?? ""}`} group={group} noun={noun} renderProject={renderProject} />
        ))}
      </ul>
      {visible < groups.length && (
        <button type="button" onClick={() => setVisible(visible + GROUPS_PER_PAGE)} className="min-h-11 px-2 caption text-accent hover:underline min-[400px]:min-h-9">
          Show more writer groups
        </button>
      )}
    </div>
  );
}
