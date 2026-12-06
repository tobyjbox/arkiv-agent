// "What am I looking at?" on the Decode map while a project is selected (A41): the marks around that
// project in plain words, matched to how the map really draws them. Pure, so the rules are tested.

export type ExplainerMark = "project" | "datasets" | "member" | "ref" | "broken";
export type ExplainerPoint = { mark: ExplainerMark; text: string };

/** The selected hub as the map shows it: its drawn name, and whether that name is inferred (`≈`). */
export type SelectedHub = { label: string; inferred?: boolean };

/**
 * The explainer's points. `refLinks`: record links on the map now. At or above `particlesAllMax` only the
 * selected project's links carry lights (graph-3d uses the same `>=`), so the sentence appears only then.
 */
export function explainerPoints(hub: SelectedHub, refLinks: number, particlesAllMax: number, particlesMax: number): ExplainerPoint[] {
  const name = hub.inferred ? `≈ ${hub.label}` : hub.label;
  const points: ExplainerPoint[] = [
    { mark: "project", text: `The big ringed planet is the project, here “${name}”.${hub.inferred ? " The ≈ means the name is inferred: guessed from its data, not a label the project set." : ""}` },
    { mark: "datasets", text: "The small glowing planets around it are its datasets, coloured by purpose or by privacy flags, as the key at the bottom shows. The soft glow around them is styling only." },
    { mark: "member", text: "The thin grey-blue lines from the project to each dataset mean “this dataset belongs to this project”. They don’t move." },
    { mark: "ref", text: `A thicker teal line with moving lights is a record link: records in one dataset hold the key of a record in another, so one dataset’s data points at another’s. The lights travel in the direction of the link. More links mean a thicker line and more lights, up to ${particlesMax}.` },
    { mark: "broken", text: "If more than half of a line’s links are broken (the record they point at has expired, was deleted or never existed), the line and its lights turn red." },
  ];
  if (refLinks >= particlesAllMax) {
    points.push({ mark: "ref", text: `Why the lights show only now: this map has ${refLinks.toLocaleString("en")} record links, so to keep it smooth only the selected project’s links carry moving lights.` });
  }
  return points;
}
