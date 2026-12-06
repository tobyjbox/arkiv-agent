# T16 — Compressed API responses again (A46)

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T15 (merged; mission queue)
- **Workspace:** branch perf/api-compression, worktree ~/dev/worktrees/arkiv-agent-api-compression (from main when claimed; never push)

## Inputs
- Owner (A46): we should have API compression.
- T03 (c0cf155): Next 15.5.29 strips `Content-Encoding`, `Content-Length` and `Transfer-Encoding` from App Router route-handler responses (send-response.js FORBIDDEN_HEADERS), so `json()` in `apps/arkiv-agent/lib/json.ts` now sends plain JSON. Its comment says `next start` compresses API output; measured on :3140 it doesn't (pages gzip, `/api/*` plain). Rabdi `/api/catalogue` is about 1.7–2.1 MB plain vs about 200 KB gzipped before; search 577 KB vs 97 KB.
- Routes: apps/arkiv-agent/app/api/{ask,catalogue,changes,datasets,glm-history,records}. Ask may stream: don't buffer a stream.

## Milestones
- [ ] Find why Next's built-in compression skips route handlers in 15.5.29 and pick the smallest durable fix with no new dependency. Candidates to weigh: Next config or a supported path that compresses route output; a thin custom server (`node:http` + `node:zlib`) in front of `next start`; serving the largest payloads another way. Say why in the handoff
- [ ] Implement it: gzip (br optional) when the client sends Accept-Encoding, plain otherwise; `Vary: Accept-Encoding`; streaming responses still stream. Fix the misleading comment in lib/json.ts
- [ ] Before/after sizes and timings for each API route on both networks (copied indexes), plus a check that browsers decode it: Ask, record tables, command palette and Catalogue work (the T03 failure modes), e2e at baseline
- [ ] If the run command for :3140 or `pnpm start` changes, update README and say exactly what the Orchestrator must change in the :3140 launch config
- [ ] Gate green (unit, typecheck, build, `pnpm deps:audit`)

## Acceptance criteria
- [ ] No new dependencies
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`; never touch the running :3140 build or the live indexes in place (copy the SQLite DB with `sqlite3 .backup` for experiments)

## Progress log

## Handoff
