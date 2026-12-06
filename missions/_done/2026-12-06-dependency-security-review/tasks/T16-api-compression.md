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
- [x] Find why Next's built-in compression skips route handlers in 15.5.29 and pick the smallest durable fix with no new dependency. Candidates to weigh: Next config or a supported path that compresses route output; a thin custom server (`node:http` + `node:zlib`) in front of `next start`; serving the largest payloads another way. Say why in the handoff
- [x] Implement it: gzip (br optional) when the client sends Accept-Encoding, plain otherwise; `Vary: Accept-Encoding`; streaming responses still stream. Fix the misleading comment in lib/json.ts
- [x] Before/after sizes and timings for each API route on both networks (copied indexes), plus a check that browsers decode it: Ask, record tables, command palette and Catalogue work (the T03 failure modes), e2e at baseline
- [x] If the run command for :3140 or `pnpm start` changes, update README and say exactly what the Orchestrator must change in the :3140 launch config
- [x] Gate green (unit, typecheck, build, `pnpm deps:audit`)

## Acceptance criteria
- [x] No new dependencies
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [x] Never run `playwright install`; never touch the running :3140 build or the live indexes in place (copy the SQLite DB with `sqlite3 .backup` for experiments)

## Progress log
- 2026-12-06 coder2: claimed (06926f4). Found the cause with `DEBUG=compression` on a local `next start` (port 3197, copied indexes). The first fix (labelling every API request in middleware) broke the Ask CSRF check, which e2e caught. Fixed by labelling GET/HEAD only. Measured, ran e2e and the gate.

## Handoff

**Done: API JSON is gzipped again for GET routes, with no new dependency and no change to the run command.** On Rabdi, `/api/catalogue` goes from 2.06 MB to 203 KB.

### Why Next skipped route handlers
- `next start` does compress everything: `router-server.js` wraps each response in its bundled `compression` middleware unless `compress: false`. Pages gzip; route handlers didn't.
- Next 15.5.29's `sendResponse` copies a route handler's headers with `res.appendHeader`, which stores `Content-Type` as an array (`['application/json']`). The middleware's filter accepts only a string, so it logged `[ 'application/json' ] not compressible`, then `no compression: filtered`.
- `sendResponse` also drops `Content-Encoding`, so a route can't gzip its own body.

### The fix
- `apps/arkiv-agent/middleware.ts`: for `JSON_API` routes (ask, catalogue, changes, datasets, glm-history, records), GET and HEAD only, set `Content-Type: application/json` on the middleware response. Next applies middleware response headers with `res.setHeader` (a string) before the handler runs, and `sendResponse` doesn't overwrite a header that is already set. So the filter passes and gzip applies.
- **GET and HEAD only, deliberately.** Next also copies middleware response headers onto the request (`resolve-routes.js`: `req.headers[key] = value`). Labelling a POST would relabel a `text/plain` body as JSON, and `refuseCrossSite` would answer 403 instead of 415. The first version did exactly that, and `e2e/ask.e2e.ts:53` caught it.
- Ask's two POSTs stay plain. They measured 0.2–4.8 KB; every large payload is a GET.
- `lib/json.ts`: the comment now says why compression works and where to list a new route.
- `lib/api-compression.test.ts` (new):
  - every `app/api/**/route.ts` is labelled on GET;
  - no POST is labelled (the CSRF case);
  - pages are left alone;
  - every listed route answers only JSON (no `new Response(`, streams or `text/event-stream`).

### Options considered
- **Next config:** none applies. `compress` only turns the same middleware on or off.
- **Custom `node:http` + `node:zlib` server in front of `next start`:** it would work, but it changes `pnpm start`, the :3140 launch config and `live.mjs`, and duplicates what Next already does.
- **`pnpm patch` of `send-response.js`:** a one-line fix, but a patched dependency that breaks on every Next bump.
- **Chosen:** middleware. About 3 lines, no dependency, survives upgrades, and is harmless once Next fixes this upstream (the header would simply already be a string).

### Sizes and timings
Local `next start` on copied indexes, warm, second of two curl runs. Plain is what main sends today: the same build without `Accept-Encoding`, and identical bytes.

| Route | Tiramisu plain → gzip | Rabdi plain → gzip | Rabdi ms plain / gzip |
|---|---|---|---|
| `/api/catalogue` | 430,593 → 46,717 | 2,064,739 → 202,616 | 4.6 / 16.0 |
| `/api/catalogue?paged=1` | 72,272 → 11,048 | 281,432 → 58,758 | 11.4 / 15.0 |
| `/api/catalogue?view=search` | 90,123 → 18,585 | 674,218 → 113,165 | 2.6 / 9.8 |
| `/api/changes` | 197 → 174 | 198 → 174 | 82.8 / 84.0 |
| `/api/datasets/[id]` | 13,430 → 3,244 | 18,080 → 4,505 | 1.8 / 2.3 |
| `/api/records/[key]` | 1,020 → 520 | 1,298 → 636 | 1.6 / 1.7 |
| `/api/glm-history?days=30` | 1,148 → 350 (one network) | | 2.7 / 2.6 |
| `/api/ask`, `/api/ask/run` (POST) | plain by design: 294, 47 | 1,730, 4,814 | unchanged |

- Gzipping costs about 10 ms of server CPU on the 2 MB catalogue. On localhost that shows up as time; over any real link, 1.86 MB less to send wins easily.
- Next streams without `Content-Length`, so the middleware's 1 KB threshold can't apply. Bodies of a few dozen bytes grow by about 20 bytes. Harmless.

### Browser check
- The e2e suite ran in real Chrome against the gzip build (`E2E_REUSE_SERVER=1 PORT=3197`); Chrome sends `Accept-Encoding: gzip`, so it decoded every API response. Ask, the catalogue, record tables, the dataset pages and the network switcher all pass.
- Result: 67 passed, 2 skipped, 2 failed. The two failures, `decode.e2e.ts:52` and `price-chart.e2e.ts:30`, already fail on main.

### Run command and :3140
Unchanged: `pnpm start` is still `next start`, so there's nothing to change in the README or the :3140 launch config. :3140 picks this up on its next rebuild after the merge. To check after it's rebuilt: `curl -sI -H 'Accept-Encoding: gzip' 'http://127.0.0.1:3140/api/catalogue?network=rabdi'` should show `Content-Encoding: gzip`.

### Checks
- No new dependencies; lockfile untouched.
- No Arkiv friction (this is Next), so no feedback entry.
- :3140 and the live indexes untouched: a test server on port 3197 used `.backup` copies and is stopped.
- Gate: `pnpm -r typecheck` clean; `pnpm test` 91 files and 905 tests; `pnpm build` compiles; `pnpm deps:audit` reports no known vulnerabilities.
