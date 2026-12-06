# Decode map selection benchmark

Clicking the `kizashi` label at 4× CPU slowdown improved median frame rate from **15.2 to 56.8 FPS**. The baseline restarted the force simulation on every click. The fix kept the layout settled while applying focus to the existing scene.

## Method

- Compared production builds from baseline `2eaa18c` and the map selection fix. Both used the same SQLite backup of Rabdi with the Decode aggregate at block **1,603,806**.
- Ran installed Chrome headless with its sandbox enabled on an Apple M4 Pro using ANGLE Metal. Used a 1440 × 900 viewport at DPR 2, normal motion, and Chrome DevTools CPU throttling set to 4×.
- Ran three alternating trials per build. In each trial, waited for the map to settle, clicked the same `kizashi` label, and verified the tooltip and selected panel named `kizashi`.
- Recorded animation frames for 2.5 seconds from pointer-down. Time to visible focus is the interval from pointer-down to the membership-line count changing from 1,443 to 2. Layout and click instrumentation was applied equally to both builds in the test copies.

## Results

| Median across three trials | Before | After |
| --- | ---: | ---: |
| Frame rate | 15.2 FPS | 56.8 FPS |
| p95 frame time | 166.6 ms | 16.8 ms |
| Time to visible focus | 331.8 ms | 179.1 ms |
| Long tasks in the sample window | 38 | 1 |

Both builds kept the selected label visible, hid the dimmed label, and restored it and all 1,443 membership lines when clearing focus. On the fixed build a real node drag still started the layout. The drag check ran once, on the final candidate trial.

The 910 unit tests and app TypeScript check passed. [Raw results](map-selection-2026-12-06.jsonl)
