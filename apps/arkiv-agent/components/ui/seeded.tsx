import { figureText, type Figure, NOT_ON_SEEDED, SEEDED_TAG_TITLE } from "../../lib/summary-copy";

/**
 * A summary figure (design/11 §2): exact values plain, sampled ones with "~" and the sample size in a
 * tooltip and, with `caption`, a line under it. The data says which it is; the UI never guesses.
 */
export function FigureValue({ figure, format, caption = false, className }: { figure: Figure<number>; format?: (n: number) => string; caption?: boolean; className?: string }) {
  const { text, caption: sample } = figureText(figure, format);
  if (!sample) return <span className={className}>{text}</span>;
  return (
    <span className={className}>
      <span title={sample} data-sampled="">{text}</span>
      {caption && <span className="block caption text-text-tertiary">{sample}</span>}
    </span>
  );
}

/** A figure seeded data can't have: an em dash with the reason, never 0 (design/11 §2). */
export function NotOnSeeded({ reason = NOT_ON_SEEDED.reason }: { reason?: string }) {
  return <span title={reason} aria-label={`Not available: ${reason}`}>{NOT_ON_SEEDED.text}</span>;
}

/** The neutral "Seeded" tag where a status dot or Active/Quiet chip would go (design/11 §2). */
export function SeededTag() {
  return <span title={SEEDED_TAG_TITLE} className="inline-flex items-center rounded-sm bg-raised px-1.5 caption text-text-secondary">Seeded</span>;
}
