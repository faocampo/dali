# Plan 10-12 execution record

Status: in progress; final Phase 10 acceptance remains open.

## Candidate and scope

Verification began on 2026-11-13 at committed baseline `0764cec78cc48f9c3c601a66fade836fd6fa08fd`. This is a shared working-tree candidate containing preserved collaboration, comments, durability and related test changes. It is not an isolated clean checkout. The complete initial tracked diff has SHA-256 `a39e494380421134355d26a1ac15a670edc5a75c3f9e64898ba1f4fb102b7575`; its source-only subset has SHA-256 `0e51a88d52990feb63e9710eb7721dc5a624448b3f65757511cc38c525692266`. Raw logs and the candidate inventory are retained outside the public repository. Final verification must recheck source identity, including initially untracked test files.

The parent owns global state, roadmap, requirements and commits. Independent verification owns the requirement report; the security auditor returns evidence for the executor to persist. The initial gates preserved production source; the bounded ordinary-board entry correction below establishes a subsequent candidate.

## Completed commands

| Command | Observed outcome |
|---|---|
| `npm test` | 48 files; 514/514 tests passed; 14.55 seconds |
| `npm run typecheck` | Exit 0 |
| `npm run typecheck:server` | Exit 0 |
| `npm run build:production` | Exit 0; existing large-chunk warning retained |
| `git diff --check` | Exit 0 |
| Impeccable context for `src/templates` | Existing design authority loaded; narrow audit allowed |
| Impeccable detector for `src/templates` | Exit 0; empty finding array; visual audit remains separate |

## Interrupted environment probe

The first complete serialized server command ran in a restricted environment. A direct loopback bind returned `EPERM`; the fixture-dependent run was interrupted with exit 130 after 636 failure lines had been emitted. No final runner summary was produced; these lines are not represented as completed unique test coverage. Remaining cases were unrun or unresolved at interruption. The original log is preserved. The complete command was restarted with authorized local fixture access and no source/test edits or exclusions.

## Preserved approved exceptions

Backlog 999.18 retains five exact WebKit recovery cases. Backlog 999.19 retains the Firefox fullscreen scenario and its downstream unreached assertions. Original tests remain enabled. These exceptions are never counted as passing, and do not authorize deferring any newly failing scenario.

See [10-09-SUMMARY.md](10-09-SUMMARY.md) (exact recovery failures and investigation), [10-11-SUMMARY.md](10-11-SUMMARY.md) (fullscreen disposition and UI evidence), and [10-12-PLAN.md](10-12-PLAN.md) (final verification obligations).

## Authorized server completion and source inventory

The complete authorized serialized server run passed **46 files / 756 tests**, zero skipped, in **218.40 seconds**. The representative backup/restore drill passed against its synthetic local failure domain; no independent infrastructure claim follows.

The initial source inventory included 477 tracked and untracked source/test/configuration files, including the two pre-existing untracked test files. Its canonical JSON SHA-256 is `cd44ec6e386749b845ec682ecb922a273db5d74c1920b83fd23a8b4e7b693ada`. Source-only diff and file-inventory fingerprints serve different purposes and are not interchangeable.

## Newly discovered ordinary-board entry defect

Independent verification found that ordinary boards begin with live collaboration disabled, while template insertion and capture require a connected live workspace. Existing acceptance fixtures enabled that flag directly and did not exercise the ordinary entry prerequisite.

Two new real-browser cases created a roadmap board through the ordinary library flow without comments or database activation. After correcting an ambiguous setup locator (two setup failures retained), both behavioral checks failed on disabled Insert/Save controls. This is new failed evidence, outside the approved browser deferrals. Test-only RED commit: `5c35dfd`.

The correction uses the existing authorized activation endpoint only after an explicit writable template entry. It synchronizes and preserves the existing board, checks account/board/generation/epoch around asynchronous boundaries, retains only gallery/capture kind and selected IDs in memory, reloads the runtime, and opens the requested surface after connection. Submission remains deliberate. Account/target cancellation, authorization loss, errors and reload-time 404 clear the pending entry. Ordinary read-only browsing does not activate editing.

Initial corrected insertion/whole-board capture passed **6/6** across three engines. A selected-object extension retained exactly one selected object in all engines, then failed three times because its test omitted required external-connection omission consent. The fixture now first asserts Save disabled and then explicitly checks Save supported content only; production consent behavior is unchanged. The extended gate adds navigation cancellation and denied-reload/fresh-access cases. These runs are tracked as retries/extensions, never added to the unique full-matrix count.

Independent security review found no high-severity gap in activation. It identified the reload-time 404 cleanup issue, which was corrected before the extended gate. Full final source, security and requirement evidence remains pending.

## Remaining work

The corrected candidate passed the fresh serialized server gate (756/756), client gate (514/514), both static checks and production build. The full browser gate includes fourteen specifications and 396 unique cases across three engines, with one worker and no exclusions. Preserve per-project identities, failures, skips and unreached assertions. Finish independent requirement/security verification and rendered Impeccable review. Prepare a fresh persistent synthetic native-review environment, then request only indispensable physical-input/fullscreen/touch/zoom acceptance. No phase completion is claimed.

## Full-browser gate: provisional failure register

The source remains frozen during the complete matrix. This register records observations before terminal results; it does not assign new deferrals or count failed cases as passing.

| Engine | Scenario | Observed failed assertion | Investigation |
|---|---|---|---|
| Chromium | Original unapplied insertion after refresh | Recovery alert absent; gallery remains busy and canvas shows intentionally induced JSON parse error | Completion/release/recovery boundary pending bounded reproduction |
| Firefox | Rich native capture | Final selection still contains an original ID after fidelity assertions pass | Test reads document delta before asynchronous insertion completion; completion barrier to verify |
| Firefox | Personal revision/deletion | Expected injected 404 console entry, observed empty list | Engine-specific console expectation; business assertions reached |
| Firefox | Lost rename response | Expected injected ERR_FAILED console entry count 1, observed 0 | Engine-specific console expectation; reconciliation/revision assertions reached |
| Firefox | Placement and protected Undo/Redo | Editor host never focused within timeout | Focus lifecycle pending reproduction; downstream history checks unreached |
| Firefox | Uncertain new-board reservation | Expected injected failure console entry count 1, observed 0 | Engine-specific console expectation; exact evidence pending final report |
| Firefox | Lost new-board creation response | Expected injected failure console entry count 1, observed 0 | Engine-specific console expectation; exact evidence pending final report |

The separately approved Firefox fullscreen failure also recurred. Additional terminal failures, if any, must be appended and classified against the exact six approved exceptions.

## Terminal baseline and bounded focus correction

The complete 396-case run ended with 376 passing and 20 failing, zero skips/retries/unrun cases, in 41.3 minutes. Its exact engine table and fifteen new project/case failures are recorded in [10-EXECUTION-EVIDENCE.md](10-EXECUTION-EVIDENCE.md) (full baseline and corrective attribution). Five failures matched approved exceptions; WebKit committed-delete recovery passed on this run. The original source fingerprint remained unchanged through the terminal gate.

An external diagnostic run retained original assertions and added focus, request and pending-store timing evidence. After a zero-case external module-discovery error was corrected, 16/18 probes passed. Firefox's early selection assertion reproduced. WebKit added a strict blob-revocation error after unapplied-insertion business assertions completed. Chromium's recovery stall did not recur. None of those outcomes replaces the original failed evidence or extends an approved deferral.

The observed focus sequence confirmed three competing destinations: canvas while the modal remained open, the old toolbar control after modal removal, then canvas again. The bounded correction assigns one destination to gallery cleanup, closes the modal before focusing it, transfers capture focus explicitly, and waits for committed personal-card DOM before consuming the handoff. Current authority and connected-element guards remain. React's commit/effect contract was checked using Context7 against the official [React useLayoutEffect reference](https://react.dev/reference/react/useLayoutEffect).

Tests retain their original selection and focus assertions, add a nonempty-selection check, and await actual insertion completion. Intentional failed-request console expectations are exact per engine and remove only validated injected diagnostics. Two navigation tests reuse the existing authenticated-library completion barrier before a second navigation. The unknown-save refresh test stays unchanged to retain in-flight status coverage.

Independent source review found no new blocker in those changes. Both typechecks and whitespace checks passed. The 96-case targeted three-engine verification finished 90/96 against corrected inventory `4cef7762480e69bd494b9ca4bfddca1e1373bcd5109fb4ce7b3127efeb053a8b`. Chromium completed 31/32; Firefox 29/32; WebKit 30/32. A progress-tail reading initially misstated Chromium as 32/32; the terminal case log corrected that claim. A six-case setup follow-up passed 6/6 and fresh Chromium UI passed 42/42. The focus patch changed two product files and seven test files, committed as `1b3f6aa`; unrelated changes remained preserved.

## Final bounded lifecycle and management corrections

Two new blockers remained after that checkpoint: Chromium deletion focus and WebKit's unchanged unknown-save refresh error. The approved workflow continued both deviations. Test-only commit `7b6db1b` recorded three-engine RED for the approved E6 heading destination and two failing lifetime unit tests, with both static checks passing.

The first repair passed 5/6 focused browser cases. A Chromium diagnostic then showed the old Preview card receiving focus immediately before removal, leaving BODY focused. The second repair keeps the deletion intent until committed personal rows exclude the deleted ID. Original deletion scenarios now pass 3/3 engines.

The WebKit retirement trace showed an operation-status read starting after `beforeunload` and before `pagehide`. Automatic recovery now requires current connectivity, while operation requests own an abortable lifetime. Late transport/decoding results preserve exact pending identity and cannot publish success. Independent review caught and corrected two intermediate edges: preparation borrowing a new restoration lifetime and journal acquisition leaving a preparing operation unrecoverable. Both dialogs pin the original action lifetime across awaits; persisted restoration reconstructs pending operations for status-only recovery. API tests pass 13/13.

The new stale-page regression required two test-only corrections: actual global session reauthorization closes stale surfaces, and a retired Chromium response does not provide the expected `finished()` barrier. Original test assertions and strict diagnostics remain. The final controlled-delivery probe and unchanged unknown-save scenario pass 6/6 engines; together with deletion this gives nine passing focused identities. All intermediate failures and the interrupted run (three pass, one fail, two unrun) are retained in [10-EXECUTION-EVIDENCE.md](10-EXECUTION-EVIDENCE.md) (complete chronological result attribution).

The final repair owns four product files (`TemplateCaptureDialog.tsx`, `TemplateGallery.tsx`, `TemplateManagementDialog.tsx`, `api.ts`) and two test files (`api.test.ts`, `templates-management.spec.ts`), committed as `3cc549440f74c88120d46c01addbb4c74e4b0f65` after focused verification and both static checks. The frozen 478-file candidate inventory is `5beb207bbd2a2ca80f68fe90f66fc8b88fb03fc074f6439532ed0b8c4008cd3a`; preserved unrelated changes remain part of the tested shared candidate. Remaining affected browser regression, final rendered evidence and physical acceptance remain separately tracked; the phase is not marked complete.

Terminal follow-up: affected regression 38/39, final Chromium UI/interaction 48/48, complete client 517/517, both statics/build/whitespace exit 0. The sole affected failure is a WebKit background timer cleanup diagnostic after completed template assertions; one unchanged diagnostic passed, with no claimed cause/fix/deferral. Final inventory remains identical. Independent verification is 70/79, security 25/25 mitigations closed, rendered GSD 16/24 and Impeccable 14/20. The fresh external native environment is running; physical outcomes and runtime disposition remain open. See [10-12-SUMMARY.md](10-12-SUMMARY.md) (incomplete checkpoint and measured work) and [10-ACCEPTANCE.md](10-ACCEPTANCE.md) (remaining gates).
