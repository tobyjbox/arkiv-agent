import { type Dataset, loadCatalogue, type Member } from "@arkiv-agent/catalogue";

export type ProjectContact = { firstName: string; role: "contact" | "maintainer" | "owner" };

const priority = { contact: 3, maintainer: 2, owner: 1 } as const;
const words = (value: string) => value.toLowerCase().replace(/[^a-z]/g, "");
const contactField = /^(project)?(contact|maintainer|owner|founder|teamlead)(firstname|givenname|fullname|name)$/;
const genericName = /^(firstname|givenname|fullname|displayname|name)$/;
const organization = /\b(team|admin|support|unknown|anonymous|project|labs?|inc|llc|ltd|dao|foundation|studio|company|corp|bot)\b/i;

function contactRole(value: string): ProjectContact["role"] | null {
  if (value === "contact") return "contact";
  if (value === "maintainer" || value === "teamlead") return "maintainer";
  if (value === "owner" || value === "founder") return "owner";
  return null;
}

function firstName(value: string): string | null {
  const name = value.normalize("NFKC").trim();
  if (!/^[\p{L}\p{M}’'\-]+(?:[ \t]+[\p{L}\p{M}’'\-]+){0,4}$/u.test(name) || organization.test(name)) return null;
  const first = name.split(/[ \t]+/, 1)[0]!;
  return /^\p{L}[\p{L}\p{M}’'\-]{0,38}[\p{L}\p{M}]$/u.test(first) || /^\p{Script=Han}$/u.test(first) ? first : null;
}

/** Prefer a declared contact to a maintainer or owner. Conflicting claims at the same rank stay blank. */
export function classifyProjectContacts(
  datasets: readonly Pick<Dataset, "id" | "project" | "discriminator" | "schema" | "isLoadGenerator">[],
  membersById: ReadonlyMap<string, readonly Pick<Member, "owner" | "status" | "attrs">[]>,
  projects: ReadonlyMap<string, string>,
): Map<string, ProjectContact> {
  const disputed = new Set(datasets.filter((d) => (d.project.conflictWallets ?? 0) > 1).map((d) => d.project.label));
  const candidates = new Map<string, { rank: number; names: Map<string, ProjectContact> }>();
  for (const dataset of datasets) {
    const { label, method } = dataset.project;
    if (dataset.isLoadGenerator || disputed.has(label)) continue;
    const kind = words(dataset.discriminator?.value ?? "");
    const namedRole = contactRole(/^project(contact|maintainer|owner|founder|teamlead)(?:profile|v)?$/.exec(kind)?.[1] ?? "");
    const isProfile = namedRole !== null || /^project(profile|metadata|team|manifest)(?:v)?$/.test(kind);
    if (!dataset.schema.some(({ name, type }) => type === "str" && (contactField.test(words(name)) || (isProfile && genericName.test(words(name)))))) continue;

    for (const member of membersById.get(dataset.id) ?? []) {
      if (member.status !== "live") continue;
      const wallet = member.owner.toLowerCase();
      const assigned = projects.get(wallet);
      if (method === "label" ? assigned !== label : assigned !== undefined || wallet !== label.toLowerCase()) continue;
      const project = assigned ?? wallet;
      const recordRole = member.attrs.get("role");
      const profileRole = namedRole ?? (recordRole?.type === "str" ? contactRole(words(recordRole.value)) : null);
      for (const [field, attribute] of member.attrs) {
        if (attribute.type !== "str") continue;
        const key = words(field);
        const explicit = contactField.exec(key);
        // A bare owner_name often refers to the record or file. It needs project metadata context.
        const role = explicit && (explicit[1] || isProfile) ? contactRole(explicit[2]!) : isProfile && genericName.test(key) ? profileRole : null;
        if (!role) continue;
        const first = firstName(attribute.value);
        if (!first) continue;
        const rank = priority[role];
        let candidate = candidates.get(project);
        if (!candidate || rank > candidate.rank) {
          candidate = { rank, names: new Map() };
          candidates.set(project, candidate);
        }
        if (candidate.rank === rank) candidate.names.set(first.toLowerCase(), { firstName: first, role });
      }
    }
  }
  const contacts = new Map<string, ProjectContact>();
  for (const [project, { names }] of candidates) if (names.size === 1) contacts.set(project, names.values().next().value!);
  return contacts;
}

export function projectContactsByProject(projects: ReadonlyMap<string, string>): Map<string, ProjectContact> {
  const { datasets, membersById } = loadCatalogue();
  return classifyProjectContacts(datasets, membersById, projects);
}
