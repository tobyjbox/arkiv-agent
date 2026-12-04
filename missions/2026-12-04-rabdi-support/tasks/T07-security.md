# T07 — Security review

- **Persona:** security_whitehat
- **Model tier:** alt-frontier
- **Depends on:** T05
- **Workspace:** read-only review of main after T05 merges

## Milestones
- [ ] Access key handling: URL-path key never in logs, error text, client bundle, screenshots or committed files
- [ ] Network selection input: only registry networks; no user-supplied RPC URL reaches the server (SSRF); host allow-list intact
- [ ] Cross-network confusion: an index or cache from one network never served as the other

## Acceptance criteria
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] Findings with severity in Handoff; no code changes
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

