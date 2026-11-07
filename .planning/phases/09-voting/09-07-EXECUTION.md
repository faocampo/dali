# Plan 09-07 execution evidence

Scope: confirmed end/cancel, aggregate-only results, terminal races and durable retention. Synthetic identities and content only; unrelated work remains outside plan commits. Server/browser suites run serially with one worker.

## Task 1 test-first evidence

- The first server attempt could not open the synthetic OIDC listener in the restricted sandbox (`listen EPERM`). This is infrastructure evidence, not behavioral RED.
- The listener-capable rerun executed three terminal tests. All failed on the intended missing end/cancel behavior: HTTP 400 instead of the required 200 acknowledgment. The complete unchanged TAP report passed `tdd-red-evidence` with `RED_EVIDENCE_OK`; semantic review confirmed the authenticated fixture completed before the terminal assertion. Raw reports remain outside publishable content.
- Initial static checking found an unused fixture import and the test's cast across the intentionally unextended action union. The test-only correction removed the unused import and made the unknown boundary explicit. Both static checks passed before RED commit `508af57`.

## Task 1 implementation checks

- Initial implementation static checking found that TypeScript did not narrow the combined terminal action type from its two action literals. A structural discriminant now narrows the terminal branch; both static checks passed.
- Terminal server suite: 3/3 passed, 1.01 seconds including runner startup.
- Initial authenticated Chromium tracer: 1/1 passed, 26.9 seconds including startup. It verifies confirmation focus/Escape, end, durable refresh, Viewer results, deliberate fresh draft/back navigation, default allowance, and cancel without results.
- The tracer was then expanded to verify native card movement and saved comments after completion; subsequent outcome is recorded below.

## Implementation adjustments

- The durable action union also lives in `src/canvas/voting/storage.ts`; its narrow extension is necessary for end/cancel to use the existing journal and digest protocol.
- The previous backup validator required a result for every frozen setup card. Approved end semantics exclude cards deleted before completion. The validator now requires a result for every available terminal card. Terminal availability reconciliation only updates cards with frozen results, so Undo cannot invent an excluded result; setup rows remain retained.

The parent retains phase-wide state, roadmap and requirement-update ownership. Prior acceptance deferrals and the unestablished Plan 09-05 timer console failure remain unchanged.
