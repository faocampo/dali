# Phase 9 — Rendered voting review

> Current disposition (2026-11-10): the final reviewed Chrome/macOS scope at `c906e77` is explicitly accepted. The closure delta audit at the end of this document supersedes historical pending-acceptance statements. Native fullscreen Escape, timer/comments coexistence and unreviewed native browser/touch checks remain deferred.

> Evidence scope update: the review below describes revision `54f1c73`. Subsequent Chrome/macOS human review requested compact responsive controls, direct canvas voting, invitation notifications and canvas input repairs. Those amendments are tracked in [09-NATIVE-REFINEMENTS.md](09-NATIVE-REFINEMENTS.md) (authorized changes and verification obligations). The amendments are implemented and verified in their own record, including 87 distinct passing browser cases and a final 54/54 UI run with all 150 obligations. Their rendered export is [09-NATIVE-VISUAL-REVIEW.html](09-NATIVE-VISUAL-REVIEW.html) (six embedded synthetic captures). The historical scores and gates below remain scoped to their original candidate. Revised human acceptance remains open.

**Disposition: current automated and rendered evidence ready.** The corrected candidate passes the full voting browser suite and strict UI matrix. Three P2 UI contract findings are corrected and verified below. The earlier intermittent runtime failure is retained with unknown cause; the current full gate passes. Independent rereview and Plan 09-12 human acceptance remain pending.

## Evidence and implementation integrity

The implementation preserves the approved Dalí light canvas system: Inter text, ink/surface/accent tokens, compact anchored desktop panels, narrow modal panels, explicit invitation, private personal ballots and aggregate results. The refreshed bounded visual pass inspected all 26 current authenticated synthetic screenshots and the saved standalone HTML at desktop and mobile widths. Two explicitly historical screenshots provide before-correction comparisons. The detector returned zero findings on the voting controls, styles and badge components; the initial review and independent verification identified the three corrected obligations below. The refreshed surface passes the scoped integrity review; human phase acceptance remains separate.

Open [09-VISUAL-REVIEW.html](09-VISUAL-REVIEW.html) (standalone review with 26 current PNGs, two historical comparisons, measured accessible names and provenance). See [09-EXECUTION.md](09-EXECUTION.md) (current gates, preserved failures and owning-plan repairs) and [09-VALIDATION.md](09-VALIDATION.md) (requirement/task evidence map).

Candidate revision: `54f1c730d09b702e09c766ea2d7e88fa4686445c`.

- Tracked source SHA-256: `e9ea64343169a562417e6bdbae543d9d141e73d761b72b34587b129de24ab91c`.
- Composed source SHA-256, including preserved preexisting untracked test inputs: `0db3942e6992cfab1da22db4bfd35d42c319ef799572729dfe507c44041fd158`.
- Capture engine: Chromium `151.0.7922.34`; 18 authenticated existing UI flows passed, zero skips/retries, 74.17 seconds. The capture copy adds screenshots and an actual cancel-confirmation open/dismiss action. Loading/error states use the existing controlled request fixtures; application DOM renders all states.
- Independent three-engine automated UI gate: 54/54 cases, 150/150 state/project obligations, 270 recorded assertions, zero missing/failed/skipped/retried obligations, 248.70 seconds.
- Export verification: all 28 embedded PNGs decode; 28 valid figure anchors; no external requests or page errors; no horizontal overflow at 1440px or 390px. Both saved HTML renders were visually inspected.
- Captions include synthetic role, engine/version, configured and measured viewport, fullscreen state, test name, UTC capture time and individual image SHA-256. Raw logs and original capture metadata remain outside publishable repository content. Screenshots were inspected for synthetic content before embedding.

## Audit health score

Scores describe the observed voting surface and implementation scope; they do not certify WCAG conformance, native hardware behavior or product acceptance.

| Dimension | Score | Evidence and limit |
|---|---:|---|
| Accessibility | 3/4 | Visible focus, labeled allowance/error, native controls, confirmation focus and keyboard paths pass. Native browser zoom remains untested; existing assistive-technology backlog 999.3 is retained. |
| Performance | 3/4 | Scoped native subscriptions, coalesced frame updates and cleanup have regression coverage; static UI avoids expensive decorative animation. Existing application chunk advisory remains; no isolated voting frame-time or bundle benchmark. |
| Responsive design | 3/4 | Actual 320/390/707/1440px captures, long text, scrollable panels and fullscreen tested. Physical touch/zoom still require human evidence. |
| Theming | 3/4 | Voting surfaces consistently use approved light-theme tokens. Full theme switching and dark mode are outside this pinned design contract. |
| Implementation integrity | 4/4 | Product-specific invitation/privacy/result hierarchy and native canvas integration are coherent. All three reviewed UI contract gaps have focused and three-engine coverage. |
| **Total** | **16/20** | **Good within inspected scope; historical runtime uncertainty and human acceptance limits remain.** |

## Findings and disposition

### Historical P1 — Intermittent runtime failure; current full gate passes

The earlier full five-file run at the preceding candidate passed 77/78 cases and recorded a WebKit timer-request access-control console error during invited-editor cleanup. Focused diagnostics did not establish its cause; controlled navigation cancellation produced no matching console error. No allowance or suppression was introduced.

After the independently requested UI corrections, the complete current five-file three-engine run passed **78/78 in 504.06 seconds**, including that WebKit journey. The orchestrator confirmed that this complete current run satisfies the automated gate while retaining the earlier failure and unknown cause. No timer-source fix or causal explanation is claimed. Full results and failed evidence remain in the execution record.

### Corrected P2 findings — E8, E3 and E4

| Finding | Before | Correction and observed evidence |
|---|---|---|
| E8 failed-load status | Error/retry appeared alongside Loading voting in panel and tooltip. | Explicit read-loading state now drives progress versus failure. A held retry removes old failure text, hides duplicate retry and restores loading; failure shows retry and Voting unavailable. Current desktop/320px captures confirm the distinction. |
| E3 invitation contract | Invitation omitted eligible-card count and privacy explanation. | Authoritative available-card count and Only you can see your votes until voting ends appear before Join. Current 320px invitation capture shows two eligible cards and readable privacy text. |
| E4 accessible action names | Add/Remove names included action/card but omitted confirmed own count. | Names include full card label and Your votes: n. Browser assertions cover zero, acknowledged one and held pre-commit zero; captured DOM metadata exposes the actual names in expandable export details. |

Owning source: `src/header/VotingControls.tsx` (rendered state/copy/labels), `src/canvas/account/voting.ts` (explicit read progress with current ownership fence). RED commit `1f3e444`; correction `54f1c73`. Full client 459/459; focused UI 2/2; full affected browser 78/78; strict UI 54/54 and 150/150 state obligations; timer 9/9. The final images preserve the approved palette, typography and controls. No visual redesign was introduced.

Current unresolved blocking visual findings: **0**. Reviewed P2 findings corrected: **3**. The historical runtime finding has a clean current full run and an unknown prior cause. Human acceptance gaps remain explicit below; no missing evidence is recast as a proven visual defect.

## Rendered observations

| Surface | Inspected evidence | Observation |
|---|---|---|
| E1 / E2 entry and setup | `UI-E1-overflow`, `UI-E2-populated`, `UI-E2-partial`, `voting-320/390/707/1440` | Expanded setup retains selected-card list, explicit participant allowance and fixed action footer. Invalid 100 remains editable with a visible field outline and whole-number guidance. Long content scrolls within the panel. |
| E3 invitation | `UI-E3-populated` | Eligible-card count, allowance and privacy explanation precede explicit Join voting and private ballot controls. Long card labels wrap/clamp with native disclosure. |
| E4 personal ballot | `UI-E4-populated`, `E3-E4-E5-owner/editor` | Remaining votes, privacy explanation, own counts and Add/Remove controls remain visually distinct. Owner and Editor screenshots show different own totals. |
| E5 card badges / observer | `E3-E4-E5-viewer`, recipient and result captures | Viewer sees an observation explanation and neutral eligible-card mark during voting; recipients see their own counts. Final aggregate three is consistent across roles. Selection handles and native toolbar remain visible. |
| E6 confirmation | `UI-E6-overflow`, `E6-cancel-confirmation` | End/reveal and cancel/discard consequences are distinct and wrap at 320px. Keep voting remains visible. Destructive cancel uses the danger token. |
| E7 results | `UI-E7-populated`, `voting-results-narrow`, all `E5-E7-results-*` | Aggregate ranks, zero-vote card retention and Locate card remain legible. Viewer has no writer-only New voting session action. |
| E8 recovery/access | `UI-E8-loading/error`, `E8-recovery-320`, `E8-read-access-loss` | Retry remains reachable; access removal replaces board content and focuses its heading. Loading and failed/retry states now have distinct copy and tooltip. |
| Fullscreen / local tools | `voting-fullscreen-320/1440`, `comments-draft-restored` | Actual fullscreen flag and viewport recorded. Short fullscreen viewport uses scrollable ballot content. Returning to Comments preserves the synthetic draft and focus. |

Measured/source-backed styling: panel body is 14px/1.5 and heading 16px/1.25; confirmation heading is rendered at its existing larger dialog scale. Panel buttons and allowance inputs are at least 44px high. Checkbox labels provide the larger hit area; the native checkbox itself is 16px. Trigger/badges use the approved 40px fine-pointer size and 44px coarse-pointer rule. The 40px desktop exception is part of the approved contract and is not reported as a mobile failure.

Token contrast against white, calculated using sRGB relative luminance: ink `#171126` 18.35:1; muted `#6b6179` 5.82:1; accent `#6840e8` 6.02:1; field border `#91859f` 3.47:1; danger `#b12d52` 6.24:1. Disabled controls are visually muted. This sampling does not certify every inherited native-canvas color combination. Reduced-motion CSS keeps immediate state feedback and removes transitions/animation for these static controls.

## Remaining acceptance scope

Native Escape exited fullscreen in Firefox and WebKit. Chromium harness Escape retained fullscreen; API-exit cleanup passed separately. Firefox's configured 320px native fullscreen expands to a wider measured viewport, so that case proves fullscreen lifecycle, while the separate true 320px modal case proves narrow geometry. The HTML embeds Chromium screenshots only; the three-engine result is reported separately.

Native browser zoom, physical touch/mouse/keyboard interactions and the explicit final visual verdict remain Plan 09-12 work. Existing assistive-technology backlog 999.3 remains unchanged. Independent rereview is pending. Plan 09-11 completion records automated/rendered evidence only; Plan 09-12 retains native and human acceptance.

Recommended next step: independent rereview of the corrected candidate, then the bounded Plan 09-12 native/product walkthrough. The requested clarification corrections and bounded visual confirmation are complete; further cosmetic changes are not proposed.

## Final six-pillar delta audit — 2026-11-10

**Verdict: PASS within the accepted review scope; 18/24.** This is an inline bounded audit following the final vote-chip, management and results amendments (`0e445a2`, `61128a1`, `c906e77`). The original 16/20 rubric above remains historical. The six-pillar score below is a separate rubric and should not be compared arithmetically with that score.

Reviewed current control/badge/stepper source and styles, the approved UI contract amendments, and saved synthetic PNGs extracted directly from [09-VOTE-CHIP-REVIEW.html](09-VOTE-CHIP-REVIEW.html) (desktop invitation and narrow chip views), [09-MANAGEMENT-POLISH.html](09-MANAGEMENT-POLISH.html) (narrow management controls), and [09-RESULTS-POLISH.html](09-RESULTS-POLISH.html) (desktop and narrow ranked results). Five saved captures were independently viewed. This audit captured no new browser session. The recorded live checks belong to their originating refinement runs in [09-NATIVE-REFINEMENTS.md](09-NATIVE-REFINEMENTS.md) (actual checks and retained failures).

| Pillar | Score | Observed evidence and limitation |
|---|---:|---|
| Copywriting | 3/4 | Invitation retains explicit Join, allowance/card count and privacy explanation. Gesture guidance matches click/drag/double-click behavior. Result ranks and singular/plural vote totals remain clear. Spoken assistive use remains deferred. |
| Visuals | 3/4 | Shared vector chip, compact management actions and ranked result rows follow the approved system. Saved narrow panel and captured native-menu layering remain legible. Physical touch coverage remains deferred. |
| Color | 3/4 | Semantic violet vote/action hierarchy, muted secondary text and danger cancellation remain token-based. This audit retains earlier contrast samples without claiming a new exhaustive contrast measurement. |
| Typography | 3/4 | Single wrapping labels replace duplicate disclosure. Rank and total metadata remain subordinate to card name; long-label checks are in the final affected three-engine run. Native zoom scope is only the recorded Chrome/macOS user review. |
| Spacing | 3/4 | Compact result grid aligns locate actions; management actions wrap with an 8px gap. Coarse-pointer rules retain 44px controls. Saved 390px views remain readable; no new viewport measurement was made by this audit. |
| Experience Design | 3/4 | Explicit join, server-confirmed personal counts, pending gates, end/cancel confirmation, results and continued editing remain wired. Current user acceptance is scoped; remaining native fullscreen Escape and timer/comments coexistence remain deferred. |
| **Total** | **18/24** | **No new blocking visual finding in the final delta.** |

The final affected browser record is 9/9 across Chromium, Firefox and WebKit. Earlier 54/54 and 150/150 matrix evidence stays attached to its recorded source, with all prior failures/interrupted attempts preserved. [09-ACCEPTANCE.md](09-ACCEPTANCE.md) (exact 2026-11-10 scoped response) supersedes prior requests for a final human verdict. Backlog 999.17 tracks the remaining Phase 9 native checks; prior deferrals remain intact. These UI findings do not determine the current server-regression or phase-advancement verdict.
