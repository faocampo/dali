# Plan 09-02 execution evidence

All fixtures use synthetic identities and canvas text. Source changes are confined to the seven approved files. Unrelated working changes were preserved. Server and browser suites used one worker and ran sequentially in the exclusive test lane.

## Test-first evidence and retained failures

- Initial browser launch failed before discovery because the restricted environment denied the local listener. The approved local-server command then ran with the necessary execution permission; this infrastructure failure was not RED evidence.
- Initial mixed native fixture injected map/note records and failed strict console accounting with four document-push conflicts. The fixture was replaced with native sticky and mind-map creation controls. No console assertion was relaxed.
- The corrected native fixture reached its intended RED assertion: the draft did not display three selected eligible cards. The exact three-card assertion remains in the final test.
- Initial server RED executed two new targets: negative geometry was accepted with 200 instead of 409, and stale invitee rejection lacked affected IDs. Nested TAP with a multiline assertion was rejected by the machine classifier as malformed. A fresh focused tap-flat run retained the actual 200/409 assertion and received `RED_EVIDENCE_OK`. Raw machine records stay in ignored local runtime storage because runner output contains host paths.
- First implemented browser run passed the three-card assertion but failed a label locator that matched the canvas, visible summary and hidden disclosure. The locator now explicitly targets the voting panel summary.
- Next browser run completed start and invitation but failed an expected-order assertion. Native selection separates surface elements from block selections. The assertion now independently reads the native selection order before opening and compares every frozen database ID against that exact order. It continues to require exactly the explicitly selected three eligible cards.
- Mixed-card tracer then passed, including its required repeat after production commit `69ed207` (one case, 24.9 seconds total).
- Task 2 RED showed that an invitee with blank display metadata was accepted. A fresh tap-flat run received `RED_EVIDENCE_OK`; implementation now disables that roster row and rejects the invitation transactionally.
- Additional transport validation initially returned 500 instead of the required 413 because the shared application error handler rewrites parser errors. The voting route now handles only its body-too-large error explicitly. Its inherited 16 KiB bound is preserved. The admitted-offline test uses 40 participants within that bound; it tests absence of a 20-person admission limit, not high-concurrency performance.

## Final verification

Final production revision: `1c0fb2056493986200f6fcb69edef7e2fde43b1f`.

| Command | Result | Duration |
| --- | --- | --- |
| `npm run test:server -- server/boards/voting.test.ts --maxWorkers=1` | 10 passed, zero failed/skipped, rerun on final commit | 2.08 seconds |
| `npm test -- src/canvas/voting/eligibility.test.ts` | 7 passed, zero failed/skipped, rerun on final commit | 410 ms |
| `npm run test:browser -- tests/voting.spec.ts --project=prod --workers=1` | 3 passed, zero failed/skipped; final source exactly matches final production commit | 32.5 seconds |
| `npm run typecheck` | Passed on final source | Not separately measured |
| `npm run typecheck:server` | Passed on final source | Not separately measured |
| `git diff --cached --check` | Passed before every commit | Not separately measured |

The browser cases cover offline filtering, preserved attempted invalid strings, default five and accepted 99, unchecked self-invitation, unavailable metadata, all three native card kinds, excluded container count, panel-close draft retention, frozen native order, start without joining, refresh persistence and Viewer observation. Strict unexpected console/page-error checks remain active. Native parity covers reserved IDs, internal rich text, empty/unsupported shapes, malformed geometry/membership, text erasure, collapse, fresh clones and bounded inert text. Controller tests cover affected-row retention, explicit review, fresh operation identity, competing-session transition and late acknowledgment lifetime fencing. Server tests cover current authority after the commit barrier, minimal roster projection, owner-only directory/grant permissions, duplicate IDs, numeric bounds, one-winner starts, durable receipts, frozen labels and transport errors.

Existing build warnings about mixed static/dynamic imports and bundle size were observed and left outside this plan. Earlier phase deferrals remain unchanged. No deferred heavy-load suite was launched. Cross-browser voting, the complete 50-state visual matrix, Impeccable output and final human acceptance remain the explicitly planned later phase gates.

## Documentation used

- Yjs shared-type documentation ([https://github.com/yjs/docs/blob/main/api/shared-types/y.text.md](https://github.com/yjs/docs/blob/main/api/shared-types/y.text.md)) and delta format ([https://github.com/yjs/docs/blob/main/api/delta-format.md](https://github.com/yjs/docs/blob/main/api/delta-format.md)): native rich-text extraction.
- Fastify 5.12.5 route documentation ([https://github.com/fastify/fastify/blob/v5.12.5/docs/Reference/Routes.md](https://github.com/fastify/fastify/blob/v5.12.5/docs/Reference/Routes.md)) and server limits ([https://github.com/fastify/fastify/blob/v5.12.5/docs/Reference/Server.md](https://github.com/fastify/fastify/blob/v5.12.5/docs/Reference/Server.md)): scoped parser-error handling without changing the inherited limit.
