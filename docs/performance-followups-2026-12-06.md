# Performance follow-ups for 6 December 2026

## Decode map rendering

Prototype batched or instanced node cores, halos, rings and links. Keep the visible labels, their exact click targets, nearer-planet priority and current camera behavior. Compare the same Rabdi snapshot before and after in Chrome at normal speed and at 4× CPU slowdown. Record draw calls, settled idle and hover FPS, p95 frame time, drag and selection. The settled Rabdi baseline was about 28 FPS and 5,600 draw calls per frame. Aim for at least 34 FPS at 4× as a first test of a 20% gain.

## Rabdi history replay

Check whether the configured Arkiv endpoint supports a documented bulk receipt or historical event read with equivalent coverage. A 10,000-block replay made 10,000 block calls and 10,572 receipt calls. Halving the receipt calls would remove about 26% of those RPC calls. Run a paired replay on the same confirmed range, keep rate limits unchanged, and verify identical events, state and decoded records. Measure wall time and retries as well as request counts. Transaction input reuse is already shipped and improved total time by about 1.4% on that slice.
