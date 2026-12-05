# T26 — Loading feedback when switching tabs (A27)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** — (base: main, current tip)
- **Workspace:** branch feat/loading-feedback, worktree ~/dev/worktrees/arkiv-agent-loading-feedback (from main; never push)

## Inputs
- Owner (A27): switching Insights → Catalogue on Rabdi shows ~5 s of shimmer only; wants more feedback, with a text description of what is loading
- Code: apps/arkiv-agent/app/loading.tsx (one shared skeleton, no text); app/catalogue/page.tsx (force-dynamic, full catalogue server-rendered); same pattern on the other tabs
- Owner design rules: plain words, the network named, theme tokens only (light and dark), no layout jump when the page arrives

## Milestones
- [ ] Measure the Rabdi and Tiramisu Insights → Catalogue switch (server time, payload size, client render) and record where the ~5 s goes
- [ ] Per-tab loading state with a visible, screen-reader-announced line saying what is loading and on which network (e.g. "Loading the Rabdi catalogue · 1,889 datasets"), and a calmer progress cue if the wait passes ~1.5 s; keep the skeleton shape matching each page
- [ ] If the measurement shows a safe cut (payload size, repeated work), make it or list it in the handoff with numbers; no behaviour change to the catalogue
- [ ] Gate green; handoff with before/after timings

## Acceptance criteria
- [ ] Each top-bar tab's loading state names what is loading and the network; the text has role="status" (announced once)
- [ ] Works in light and dark, at 375 px and desktop; respects prefers-reduced-motion
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff
