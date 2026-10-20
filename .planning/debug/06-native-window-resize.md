---
status: resolved
trigger: Canvas appears to retain its size when the review browser window grows
updated: 2026-10-20
---

# Native review window resize

## Cause

The temporary headed review launcher used `browser.newContext({ baseURL })`.
Playwright defaults to a fixed 1280 by 720 viewport, independent of the actual
window dimensions. The canvas correctly tracked that fixed page viewport.

Reference: [Playwright viewport option](https://playwright.dev/docs/api/class-browser#browser-new-context-option-viewport).

## Reproduction and correction

The headed Chromium regression in `tests/native-window-resize.mjs` changes the
actual browser window bounds, without using page viewport emulation. It compares
the original default context against `viewport: null` from
`scripts/native-review-context.mjs` on an existing synthetic board.

| Context | Window | Page | Canvas and renderer |
| --- | --- | --- | --- |
| Original fixed viewport | 800 × 600 | 1280 × 720 | 1280 × 656 |
| Original fixed viewport | 1200 × 900 | 1280 × 720 | 1280 × 656 |
| Corrected native viewport | 800 × 600 | 800 × 513 | 800 × 408 |
| Corrected native viewport | 1200 × 900 | 1200 × 813 | 1200 × 749 |
| Corrected native viewport, shrink again | 800 × 600 | 800 × 513 | 800 × 408 |

Both reproduction and corrected growth/shrink assertions passed. No canvas
product change was needed. The temporary launcher now uses the shared context
options. `scripts/open-native-review.mjs` opens Owner, Editor and Viewer contexts
on an existing local synthetic board using these options.

All three corrected review windows opened successfully on the existing board.
Client and server typechecks, all three script syntax checks, and whitespace
validation passed.

Run either script with `DALI_REVIEW_URL` set externally to the synthetic board.
The fixture service must already be running. Existing review windows retain
their original context settings; newly opened windows use native sizing.

## Acceptance boundary

This verifies actual headed Chromium window growth/shrink and matching canvas
renderer dimensions. Phase 6 native human acceptance remains open. Fixed-viewport
review windows must not be used as evidence for physical window resize or native
browser zoom. Original acceptance results retain their documented scope.
