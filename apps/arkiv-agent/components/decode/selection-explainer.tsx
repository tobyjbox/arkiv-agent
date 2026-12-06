"use client";

import { CircleHelp } from "lucide-react";
import { useRef } from "react";
import { type ExplainerMark, explainerPoints, type SelectedHub } from "../../lib/map-explainer";
import { Dot, GUIDE_ID, Line } from "./map-guide";
import { BROKEN_COLOR, GUIDE_COLOR, LINK_KINDS, MEMBER_COLOR, PARTICLES_ALL_MAX, PARTICLES_MAX } from "./palette";

const REF = LINK_KINDS.find((k) => k.kind === "ref")!.color;
const MARK: Record<ExplainerMark, React.ReactNode> = {
  project: <Dot c={GUIDE_COLOR.project} size={14} />,
  datasets: <Dot c={GUIDE_COLOR.dataset} size={7} />,
  member: <Line c={MEMBER_COLOR} />,
  ref: <Line c={REF} />,
  broken: <Line c={BROKEN_COLOR} />,
};

/**
 * "What am I looking at?" while a project is selected (A41): the marks around it in plain words, in the
 * Guide's style, ending with a way into the full Guide.
 */
export function SelectionExplainer({ hub, refLinks }: { hub: SelectedHub; refLinks: number }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const points = explainerPoints(hub, refLinks, PARTICLES_ALL_MAX, PARTICLES_MAX);
  const openGuide = () => {
    dialog.current?.close();
    (document.getElementById(GUIDE_ID) as HTMLDialogElement | null)?.showModal();
  };
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()}
        className="flex items-center gap-1.5 rounded-full border border-border-default bg-overlay px-3 py-1.5 caption text-text-primary shadow-[0_4px_16px_rgba(0,0,0,0.5)] light:shadow-soft hover:bg-raised">
        <CircleHelp size={14} aria-hidden /> What am I looking at?
      </button>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: Esc closes a modal dialog natively; the click is for the backdrop only. */}
      <dialog ref={dialog} onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }} aria-labelledby="selection-explainer-title"
        className="m-auto max-h-[86vh] w-[min(560px,calc(100vw-32px))] overflow-y-auto rounded-md border border-border-default bg-surface p-0 text-left text-text-primary shadow-[0_24px_80px_rgba(0,0,0,0.7)] light:shadow-soft backdrop:bg-black/70 backdrop:backdrop-blur-sm">
        <div className="space-y-4 p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 id="selection-explainer-title" className="text-[18px] font-semibold">What am I looking at?</h2>
            <button type="button" onClick={() => dialog.current?.close()} className="caption shrink-0 rounded-full border border-border-default px-3 py-1 text-text-secondary hover:text-text-primary">Close</button>
          </div>
          <ul>
            {points.map((p) => (
              <li key={p.text} className="border-t border-border-subtle py-2.5 text-text-secondary first:border-t-0">{MARK[p.mark]}{p.text}</li>
            ))}
          </ul>
          <button type="button" onClick={openGuide} className="caption text-accent hover:underline">Open the full Guide</button>
        </div>
      </dialog>
    </>
  );
}
