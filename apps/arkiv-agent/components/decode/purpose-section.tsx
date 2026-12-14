import type { Purpose } from "@arkiv-agent/decode";
import { purposeView } from "../../lib/purpose-view";
import { ARCHETYPE_COLOR } from "./palette";

const Term = ({ w }: { w: string }) => <code className="mr-1 rounded-sm bg-raised px-1 font-mono">{w}</code>;

/** The project panel's "Appears to be" section (classification-enhance S4); the mapping lives in purpose-view. */
export function PurposeSection({ purpose, traits }: { purpose: Purpose; traits: string[] }) {
  const v = purposeView(purpose);
  return (
    <section data-testid="purpose-section">
      <h3 className="label text-text-tertiary">Appears to be</h3>
      <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[15px] font-medium">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: ARCHETYPE_COLOR[purpose.archetype] }} aria-hidden />
        {v.label}
        {v.subcategory && <span className="font-normal text-text-secondary"><span className="sr-only">, </span>· {v.subcategory}</span>}
        {v.measure && <span data-testid="purpose-measure" className="caption font-normal text-text-tertiary"><span className="sr-only">, </span>{v.measure}</span>}
      </p>
      {v.summary && <p className="mt-1 text-text-secondary">{v.summary}</p>}
      {v.groups.length === 0 ? <p className="caption mt-1 text-text-secondary">{v.empty}</p> : (
        <dl className="caption mt-1 space-y-0.5 text-text-secondary" data-testid="purpose-evidence">
          {v.groups.map((g) => (
            <div key={g.title}>
              <dt className="inline">{g.title}: </dt>
              <dd className="inline">{g.terms.map((w) => <Term key={w} w={w} />)}</dd>
            </div>
          ))}
        </dl>
      )}
      {v.alternatives.length > 0 && <p className="caption mt-1 text-text-secondary">Also possible: {v.alternatives.join(", ")}</p>}
      {v.baseline && <p className="caption mt-1 text-text-tertiary">{v.baseline}</p>}
      <ul className="mt-2 space-y-0.5 text-text-secondary">{traits.map((t) => <li key={t}>{t}</li>)}</ul>
    </section>
  );
}
