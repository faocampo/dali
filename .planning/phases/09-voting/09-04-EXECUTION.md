# Plan 09-04 execution evidence

Status: complete at production revision `921c581`. Parent orchestrator owns STATE and ROADMAP updates.

## Task 1

- Baseline: `7645933`; RED commit: `e03e3a1`.
- Created both planned test files before production edits.
- Initial endpoint run could not bind the synthetic OIDC listener in the sandbox. Authorized local-listener rerun executed the actual assertions.
- RED: committed native deletion retained a spent vote (remaining allowance expected 2, observed 1). The focused unchanged TAP report passed `RED_EVIDENCE_OK`. Reporter files remain outside publishable content because runner output contains host paths.
- Current endpoint suite: 9/9 passed, 1.90 seconds. Covers shape, sticky and topic deletion through live/non-live endpoints, exact live receipt replay, zero-vote deletion, authority/reservation rejection and injected rollback at document storage and receipt insertion.
- Both TypeScript checks passed after current source changes.
- Browser tracer remains unresolved: first center-click/Backspace attempt and second focused Delete attempt left availability unchanged. A third run waiting for the selection reservation release timed out. Bounded DOM/focus inspection established that the center click selected the exact card but entered text editing (`editing: true`, focused `DIV`, hit the card's native text span). The final correction pressed Escape to finish text editing and awaited release; that clears selection, so the following exact selected-ID assertion failed with an empty array. No native deletion or Undo browser pass is claimed.
- At the checkpoint, production source was uncommitted and Task 2 had not begun. The continuation below supersedes that temporary position.

## Checkpoint and continuation

The executor's three-auto-fix limit is reached for the native fixture. Continue from Task 1 browser interaction in a fresh executor. Establish a public UI selection outside the text editing target (for example, inspect and click the shape edge), prove the selected native ID and non-editing state, then invoke native Delete and observe the committed refund. Preserve the existing real document endpoint assertions. After the tracer passes, commit Task 1 and execute Task 2's actual Undo/Redo, delayed-generation, provisional/rollback and cross-engine acceptance.

No product architecture or user decision was missing. The pending issue was a browser fixture interaction sequence.

## Resolved continuation

The parent inspected the native hit target and corrected selection to clear empty canvas, then click the shape edge outside the text. The fixture explicitly checks `editing: false` and the selected native ID before Delete. The unchanged native refund oracle passed in Chromium (1/1, 24.1 seconds including startup). Task 1 production was committed as `cd5a3c0`.

Task 2 RED (`32fef99`) demonstrated missing own-refund feedback using actual endpoint projections. Unmodified focused TAP passed `RED_EVIDENCE_OK`. The first expanded history run passed 12/15 and exposed a fixture mistake: wrapping Undo inside an outer ordinary Yjs transaction changed its origin and cleared Redo history. Calling Undo/Redo with their native transaction origins resolved the three cases without changing production behavior.

Task 2 production (`921c581`) adds native-availability interaction guards, provisional feedback, saved-document readback, singular/plural/zero own-refund messages, restored-card recast guidance and an active no-cards state.

Final bounded evidence:

- `npm run test:server -- server/boards/voting-deletion.test.ts --maxWorkers=1`: 19/19, 3.01 seconds; includes the final access/epoch assertions after real history restoration.
- Combined voting server regression: 37/37, 5.86 seconds; the final additional scope assertions were subsequently covered by the focused run above.
- `npm test -- src/canvas/account/voting.test.ts`: 5/5, 210 ms.
- `npm run test:browser -- tests/voting-deletion.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1`: 6/6, 49.9 seconds. Two journeys per engine: provisional/committed native Delete → toolbar Undo → deliberate recast → toolbar Redo, and actual SQL-rejected native write → fresh authenticated authoritative readback.
- Rejected-write fixture permits only console resource errors on the exact injected-failure document URL containing status 500, bounded by observed failed responses. Every other console/page error fails. Successful-history fixture retains its original strict console checks.
- Both TypeScript checks, whitespace check and staged public-content review passed before production commits. No tracked file deletion occurred.

Final summary is [09-04-SUMMARY.md](09-04-SUMMARY.md) (implementation, measured commit range and acceptance limits). No phase-wide requirement completion is asserted.

## Preserved boundaries

Unrelated dirty work is preserved. No dependency installation, phase-wide requirement closure, publication or Phase 09-05 execution occurred.
