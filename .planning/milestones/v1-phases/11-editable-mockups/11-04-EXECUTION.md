# Plan 11-04 execution evidence

Scope: exact selected-screen insertion using the existing transaction, receipt and reservation interfaces. Shared comments/collaboration changes and parent planning files are preserved.

## Task 1

- RED server report `.gsd/11-04-server-red.xml`: 11 historical tests passed; targeted admission failed at the intended 201 assertion with 400 `INVALID_TEMPLATE_INSERTION`. Record `.gsd/11-04-server-red.json` classified `RED_EVIDENCE_OK`. The fixture and reservation completed before the assertion.
- Initial browser report `.gsd/11-04-target-red.xml` used an incorrect synthetic label, Desktop instead of Blank Desktop. This is invalid behavioral RED; the report remains preserved.
- Corrected browser report `.gsd/11-04-target-red2.xml`: actual screen selection and preview completed; Add component remained disabled. Record `.gsd/11-04-target-red2.json` classified `RED_EVIDENCE_OK` and semantic inspection confirmed the intended missing behavior.
- RED commit `37f9067` contains the browser atomicity/history tracer and server admission/rejection tests. Both client and server TypeScript passed before commit.
- First server GREEN report `.gsd/11-04-server-green1.xml`: all 13 tests passed. Both static checks passed on the implementation candidate.
- First browser GREEN `.gsd/11-04-target-green1.xml` retained the gallery after submission. Diagnostic `.gsd/11-04-target-diagnostic.xml` identified uncertain status; `.gsd/11-04-target-response.xml` established HTTP 409 `TEMPLATE_DELTA_MISMATCH`. No failed assertion was removed.
- Repair 1: native frame membership is a Y.Map; the initial synthetic server fixture used a plain record. Normalize membership values before exact comparison and isolated existing-content comparison, and exercise the actual Y.Map fixture. All 13 server tests pass in `.gsd/11-04-server-green2.xml`.
- Complete browser tracer `.gsd/11-04-target-green2.xml` passed 1/1 including local/peer atomicity, one-step Undo/Redo and durable reload. Task 1 implementation committed as `5909285`; both static checks passed. Post-commit feedback `.gsd/11-04-tracer-feedback.xml` passed 1/1 before expansion.

## Task 2

- RED `.gsd/11-04-races-red.xml`: both planned assertions failed. The second Button overlapped the first; the crowded-screen action committed without an explicit overlap choice. `.gsd/11-04-races-red.json` classified `RED_EVIDENCE_OK`; semantic inspection confirmed both authenticated fixtures reached insertion. Test commit `3001a0a` preceded implementation.
- Parent extended ownership to one obsolete assertion in `tests/mockups-gallery.spec.ts`: selected-screen Add component is enabled, while explicit Use Canvas and unchanged screen membership remain asserted.
- First complete candidate `.gsd/11-04-races-green1.xml`: 4/9 passed. All component families, crowded confirmation, locked-target denial and the tracer passed. Moved/removed/membership and peer-content cases captured stale peer snapshots; same-visible-state replacement also lacked a causal delivery barrier.
- Repair 1: wait for the admitted peer graph and native Y.Map struct identity on the participant pages, then release/disconnect the synthetic writer. Preserve every original no-mutation, target-copy, search, history and peer assertion.
- Next complete candidate `.gsd/11-04-races-green2.xml`: 11/12 passed. All destination changes, rename/personal Undo and selection/baseline/target changes during held reservation acquisition passed. Membership case failed runtime cleanup because the new synthetic shape omitted native shape rendering properties.
- Repair 2: derive synthetic peer shape rendering fields from the canonical Button source. Preserve runtime-error enforcement. Add actual peer text-reservation denial and deliberate retry after release to the final complete suite.
- Client catalog/capture/geometry regression: 40/40 passed. Combined insertion/templates server regression `.gsd/11-04-final-server.xml`: 29/29 passed. Additional native-parent admission probe `.gsd/11-04-parent-red.xml` passed 19/19 insertion tests before any extra production edit; this is existing-protection evidence, not RED.
- Both client and server TypeScript checks and whitespace passed on the final candidate before the added server-only parent probe.
- Final complete production Chromium regression `.gsd/11-04-final-browser.xml`: **43/43 passed**, zero failures/errors/skips; target 13, gallery 16 and native 14. Total invocation time 273.302 seconds. The added peer-reservation case passed with exact expected 409 console-event handling and deliberate retry after release.
- Final combined server report `.gsd/11-04-final-server-complete.xml`: **30/30 passed**, including 19 insertion and 11 template cases. Both static checks passed again after the extra server test. Source candidate committed as `dec051d` with no subsequent source edits.

## Retained limits

- Oversized HTTP request rejection is enforced before mutation, but the inherited global application error handler maps the body-limit error to HTTP 500 `REQUEST_FAILED`. The initial test expected 413 and failed in `.gsd/11-04-races-server.xml`. The test now records the actual status and verifies unchanged durable content. No change to the global error handler is included. Parent owns the cross-phase defect ledger.
- Shared candidate verification includes the pre-existing dirty comments/collaboration work. Only owned files are staged.

## Documentation

Yjs official documentation, [UndoManager](https://github.com/yjs/docs/blob/main/api/undo-manager.md) (origin tracking and capture boundaries), retrieved through Context7. Existing reservation and personal-capture wrappers own the one-operation boundary; the staged delta is applied with the existing local origin.

Raw test reports are ignored runtime evidence and remain outside publishable history.
