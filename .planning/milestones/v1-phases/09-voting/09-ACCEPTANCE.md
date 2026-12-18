# Voting native review — scoped acceptance recorded

Current disposition: the final reviewed candidate was explicitly accepted on 2026-11-10; see **Final scoped human acceptance** below. Earlier pending statements and unchecked original checklist items are historical records. Deferred native checks remain tracked in backlog 999.17.

Plan 09-12 task 01 is prepared. Task 02 requires an explicit human response. Human verdict, review date, reviewer scope and issue disposition remain **pending**. Preparation and automated readiness do not advance phase acceptance.

## Candidate and evidence

- Preparation base: `44ea5effd4875d8afc3a33ecfa07db41a57971ce` (independent verification and current phase position).
- Product candidate: `54f1c730d09b702e09c766ea2d7e88fa4686445c`, including the preserved working-tree inputs recorded in [09-11-SUMMARY.md](09-11-SUMMARY.md) (completed automated and rendered evidence).
- Tracked source fingerprint: `e9ea64343169a562417e6bdbae543d9d141e73d761b72b34587b129de24ab91c`.
- Composed source fingerprint: `0db3942e6992cfab1da22db4bfd35d42c319ef799572729dfe507c44041fd158`.
- Fingerprints match the completed candidate. This preparation changes review tooling and this record only. Existing unrelated working-tree changes remain preserved.
- [09-VISUAL-REVIEW.html](09-VISUAL-REVIEW.html) (standalone rendered E1–E8 review with embedded synthetic images) and [09-UI-REVIEW.md](09-UI-REVIEW.md) (visual audit and limitations) remain the saved public visual evidence.
- [09-VERIFICATION.md](09-VERIFICATION.md) (independent verification, 40/42 with human review pending) and [09-EXECUTION.md](09-EXECUTION.md) (full execution evidence and retained historical failures) define the technical scope.

Readiness smoke: `npm run test:browser -- tests/voting.spec.ts --project=prod --workers=1 --grep @09-07` passed **1/1**, 31.6 seconds total, 5.8 seconds for the case. Both `npm run typecheck` and `npm run typecheck:server` passed before the preparation commit. The original 77/78 browser run and its unknown intermittent timer-console cause remain preserved; the subsequent complete 78/78 current-candidate run is the passing gate. Preparation claims no timer repair.

## Prepared session

The agent starts and maintains the local service and opens separate authenticated synthetic Owner, Editor and Viewer browser windows. The account initials distinguish the windows: **SO**, **SE**, **SV**. Their active-board views have real native canvas cards, participant avatars and role-specific voting controls. The browser context leaves the viewport native so physical resizing and browser zoom work normally.

| Board title | Prepared state | First review action |
| --- | --- | --- |
| Voting review — invitation and private ballot | Three selected synthetic cards; Owner has used 1 of 5 votes; Editor is invited with 3 votes and has not joined; Viewer observes | Compare the three already-open voting panels, then join as Editor |
| Voting review — completed tied results | Two cards share rank 1 with 2 votes each; the third has rank 3 with 0 votes | Open the results board in a role window and open Voting |
| Voting review — retry feedback | Owner has a separate prepared tab showing the real unavailable message and Retry loading | Inspect the error, then click Retry loading to recover the 5-of-5 ballot |

Recovery provenance: the review launcher deliberately supplies invalid voting-read responses and holds that tab's live refresh until the error is visible. Its next voting read, triggered by Retry loading, uses the real local service and releases live delivery. This is a controlled failure fixture for visual/interaction review. The other role windows use normal service responses. Reopening the launcher prepares the failure again. Raw operational logs, generated ports, board identifiers and session material remain outside the repository.

The agent verified visible Owner/Editor/Viewer states and three-participant readiness, inspected actual native-window screenshots and the populated tied-result screenshot, and checked the live origin returned HTTP 200. Screenshots are synthetic readiness evidence; the human checks below remain pending.

## Bounded human checklist

Complete the first two steps before ending or cancelling the active session. Each checkbox is intentionally unchecked until the reviewer responds.

- [ ] **Invitation and privacy:** in Editor, read the 3-card invitation, 3-vote allowance and privacy explanation before choosing Join voting. Compare Owner, Editor and Viewer: only the current participant's own allocations appear during the active session; Viewer has observation controls. Use Add vote and Remove vote and check confirmed remaining allowance and personal counts.
- [ ] **Native interaction and composition:** use physical pointer and Tab/Shift+Tab/Enter/Escape. Set browser zoom to **200% using the browser's own zoom control** and resize the native window narrow. Inspect readable text, scroll access, focus visibility, close/reopen behavior and fullscreen controls. The canvas zoom indicator is a separate control. Restore browser zoom after inspection.
- [ ] **Coexistence:** open the shared timer as Owner/Editor and use a synthetic card comment. Switch between timer, comments and Voting; confirm reachable controls, legible feedback and continued canvas interaction. Check the Viewer remains read only.
- [ ] **End/cancel dialogs:** expand Manage voting on the active board. Open a confirmation and inspect initial focus, keyboard containment, Escape/cancel and focus return. Review cancellation without confirming it first; then end the session when ready and inspect shared results. A confirmed cancellation discards that session's ballots, so use a subsequent session if testing both confirmed outcomes.
- [ ] **Results and continued editing:** open the prepared tied-results board. Check the two equal rank-1 totals and zero-vote row; use Locate card and inspect results at native zoom/narrow/fullscreen sizes. Close Voting and edit a synthetic card as Owner/Editor; Viewer continues to observe.
- [ ] **Setup and allowances:** after finishing the active-board checks, use a writable board to select cards and start another voting session. Inspect invited writers, per-person allowances and explicit join. Check the management controls and confirmation language before committing the new session.
- [ ] **Recovery feedback:** switch to Owner's prepared retry tab. Read the unavailable message and activate Retry loading; verify the ballot returns with 5 of 5 votes remaining and no invented confirmed votes.

Expected response: approve the reviewed scope or list the board, role, action and observed issue. Record any scope exclusion explicitly. Native browser zoom, physical interaction and visual acceptance require that response. Spoken assistive-technology backlog **999.3** remains separate. D-13/D-14 storage decisions remain approved. Actual-provider production validation and deferred Phase 5 load work remain outside this review.

## Reproducible startup and reopening

The agent performs these commands from the repository root using existing dependencies. The service chooses available loopback ports, keeps a disposable in-memory database alive, and generates synthetic identity/session configuration in memory. Keep its process running throughout review; restarting creates fresh board URLs and state.

```sh
npm run server:build
npm run build
node scripts/prepare-voting-review.mjs
```

[prepare-voting-review.mjs](../../../../scripts/prepare-voting-review.mjs) (persistent synthetic service and populated review boards) prints the three live URLs and an external manifest location. It launches [open-native-review.mjs](../../../../scripts/open-native-review.mjs) (authenticated native role windows and controlled retry tab). The agent supplies the current links directly with the checkpoint; the reviewer only visits the windows and performs the checklist.

If windows close while the service remains running, the agent reopens them using values from that manifest:

```sh
DALI_REVIEW_URL='<active board URL>' \
DALI_REVIEW_VOTING=1 \
DALI_REVIEW_RECOVERY_BOARD='<recovery board ID>' \
DALI_REVIEW_OUTPUT_DIR='<external evidence directory>' \
node scripts/open-native-review.mjs
```

Reopening assumes the initial active session has not been consumed by the review. After destructive review actions, restart the preparer for fresh synthetic fixtures. If the service stops, the agent recreates it and supplies newly health-checked URLs before requesting review.

## Human disposition

Exact response: **pending**. Accepted scope: **pending**. Reported issues or explicitly approved deferrals: **pending**. Phase closure: **pending human disposition and independent final verification**.

## Sharing refinement — revised review candidate

The user requested compact sharing controls during review. Commit `4804762` implements that refinement; no native Voting verdict has been supplied. The review candidate is now that commit plus the preserved working-tree inputs.

- Tracked source fingerprint: `fd4963b3f63becc5076ab09bbfa5e25e5bf21237a5a784106f1c217d892996dc`.
- Composed source fingerprint: `7177af561ad6cc95305b915f68e3c41972ad8fd10dddeabed4df9800c58e2351`.
- Six targeted sharing checks pass; final desktop/mobile confirmation passes 2/2. Both static checks pass. See [09-SHARING-REFINEMENT.md](09-SHARING-REFINEMENT.md) (change and validation record) and [09-SHARING-REVIEW.html](09-SHARING-REVIEW.html) (current rendered sharing).
- Required post-refinement `@09-07` Chromium smoke passes 1/1 in 32.8 seconds (case 6.1 seconds), verifying confirmed End, refreshed results and deliberate fresh cancellation.
- The full Voting and UI matrix evidence above remains scoped to its recorded earlier revision. This amendment records affected verification; it does not relabel those runs as rerun on the sharing refinement.
- Both existing local review services returned HTTP 200 after the amendment; the rebuilt sharing bundle is available on reload.

Human review remains pending. The previous turn made implementation and verification progress. This continuation refreshed readiness and candidate provenance; progression beyond Phase 9 still requires the explicit review specified by Plan 09-12.

## Native review response — refinements requested

User reports: invitation participation, Start/End, Add/Remove, zoom, keyboard usability, dialog focus and continued shape editing work. They request invitation notices and ten UI/input corrections. Browser/platform confirmed: Chrome on macOS. The full issue list and implementation/evidence plan are in [09-NATIVE-REFINEMENTS.md](09-NATIVE-REFINEMENTS.md). These are partial successful outcomes plus actionable issues, not phase acceptance. The revised canvas-first voting experience is explicitly authorized by this response.

## Revised candidate ready for scoped review

All ten reported browser comments and the invitation notice are implemented. Candidate `7befc7d` has 476 passing client tests, both passing static checks, 87 distinct affected browser cases with passing results across preserved runs, and a final strict UI run passing 54/54 cases and 150/150 required state/browser obligations. See [09-NATIVE-REFINEMENTS.md](09-NATIVE-REFINEMENTS.md) (complete changes, current provenance and retained failures) and [09-NATIVE-VISUAL-REVIEW.html](09-NATIVE-VISUAL-REVIEW.html) (six embedded synthetic visual captures).

One earlier WebKit functional run failed the strict console cleanup check on a timer request. The final three affected cases passed a bounded retry; the original cause remains unknown and the failure remains recorded. No console suppression or broader native-device claim is introduced.

The revised review launcher supports responsive overflow controls. A fresh synthetic review service was prepared and returned HTTP 200; authenticated Owner, Editor and Viewer windows verified three participants, follow controls, Owner ballot, Editor invitation and Viewer observation. A separate recovery tab verifies explicit retry. Operational URLs and manifests remain outside this public repository.

Please review the amended fixed-height header/overflow, invitation and canvas voting feedback, menu layering, N/note Enter, eraser icon and contextual comment access. Existing successful Chrome/macOS outcomes remain recorded; final acceptance of these refinements is pending. Phase 9 remains open at Plan 09-12.


## Autonomous resumption — final refinement candidate

On 2026-11-10 the orchestrator rechecked the current checkout and review service. Current candidate is `61128a1`, following `0e445a2`, with the unrelated working-tree inputs preserved. The review origin responds HTTP 200. No new native review result is inferred from readiness.

The final amendments remove the duplicate card-name disclosure and Vote/Edit switch, connect a compact vote capsule beneath cards, and polish Manage voting. Their actual validation is recorded in [09-NATIVE-REFINEMENTS.md](09-NATIVE-REFINEMENTS.md); synthetic renders are in [09-VOTE-CHIP-REVIEW.html](09-VOTE-CHIP-REVIEW.html) and [09-MANAGEMENT-POLISH.html](09-MANAGEMENT-POLISH.html). Earlier full-matrix evidence retains its original revision scope.

The latest user request authorizes autonomous continuation with mandatory human intervention retained. It does not provide a verdict on these final refinements. The orchestrator requested explicit scoped acceptance, retaining earlier Chrome/macOS successes and asking for disposition of native fullscreen Escape and timer/comments coexistence. Phase 9 stays open; Phase 10 has not begun. The previous goal turn made implementation and verification progress; this turn reconciles the final candidate and the remaining human gate.


## Final scoped human acceptance — 2026-11-10

Exact response to the final-candidate question: **“Accept the reviewed scope; defer remaining native checks and continue.”** The question explicitly covered the latest results styling and earlier voting refinements, retained previous Chrome/macOS passes, and requested disposition of native fullscreen Escape and timer/comments coexistence.

Disposition: accepted within the reviewed Chrome/macOS scope at candidate `c906e77`, with the preserved working-tree baseline. Remaining native fullscreen Escape, timer/comments coexistence and any native browser/touch checks outside the recorded review are explicitly deferred, not passed. Prior phase and backlog deferrals remain unchanged. D-13/D-14 remain approved.

Fresh affected regression on the same source: **9/9 passed** across Chromium, Firefox and WebKit in 1.4 minutes. It covers long/unbroken labels at 320px, private ballots through final aggregate results and read revocation, singular allowance, and nested confirmation focus. The earlier interrupted setup run had no completed test results; it is not counted. Earlier full matrices retain their recorded revision scope. Current visual artifacts include `09-RESULTS-POLISH.html`, `09-MANAGEMENT-POLISH.html` and `09-VOTE-CHIP-REVIEW.html`.

Plan 09-12 human checkpoint is satisfied by this scoped acceptance. Independent final verification must complete before marking Phase 9 closed and transitioning to Phase 10.
