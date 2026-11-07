# Phase 9 — Rendered voting review

**Disposition: review evidence ready; Plan 09-11 remains blocked.** The current full voting browser suite has one unresolved WebKit timer-console failure. The rendered audit also records one minor recovery-copy issue. Independent verification and Plan 09-12 human acceptance remain pending.

## Evidence and implementation integrity

The implementation preserves the approved Dalí light canvas system: Inter text, ink/surface/accent tokens, compact anchored desktop panels, narrow modal panels, explicit invitation, private personal ballots and aggregate results. The bounded visual pass inspected all 26 original authenticated synthetic screenshots and the saved standalone HTML at desktop and mobile widths. The detector returned zero findings on the voting controls, styles and badge components; the actual rendered review identified the recovery-copy issue below. This is a scoped integrity pass with a recorded issue, rather than a phase acceptance verdict.

Open [09-VISUAL-REVIEW.html](09-VISUAL-REVIEW.html) (standalone review with 26 embedded original PNG captures and provenance). See [09-EXECUTION.md](09-EXECUTION.md) (current gates, preserved failures and owning-plan repairs) and [09-VALIDATION.md](09-VALIDATION.md) (requirement/task evidence map).

Candidate revision: `9d9ffb1aeb488ca1dcd109eaa6927028e036a921`.

- Tracked source SHA-256: `672f11e7841a31814a487e1b890103e4f333dac7094f2c452a458eb56502d563`.
- Composed source SHA-256, including preserved preexisting untracked test inputs: `b2605b806cac26aeb62b1bb634d8ef5c5e679a35f83406eef5bbec929a7dc93f`.
- Capture engine: Chromium `151.0.7922.34`; 18 authenticated existing UI flows passed, zero skips/retries, 90.94 seconds. The capture copy adds screenshots and an actual cancel-confirmation open/dismiss action. Loading/error states use the existing controlled request fixtures; application DOM renders all states.
- Independent three-engine automated UI gate: 54/54 cases, 150/150 state/project obligations, 270 recorded assertions, zero missing/failed/skipped/retried obligations, 295.36 seconds.
- Export verification: all 26 embedded PNGs decode; 26 valid figure anchors; no external requests or page errors; no horizontal overflow at 1440px or 390px. Both saved HTML renders were visually inspected.
- Captions include synthetic role, engine/version, configured and measured viewport, fullscreen state, test name, UTC capture time and individual image SHA-256. Raw logs and original capture metadata remain outside publishable repository content. Screenshots were inspected for synthetic content before embedding.

## Audit health score

Scores describe the observed voting surface and implementation scope; they do not certify WCAG conformance, native hardware behavior or product acceptance.

| Dimension | Score | Evidence and limit |
|---|---:|---|
| Accessibility | 3/4 | Visible focus, labeled allowance/error, native controls, confirmation focus and keyboard paths pass. Human assistive interaction and native browser zoom remain untested. |
| Performance | 3/4 | Scoped native subscriptions, coalesced frame updates and cleanup have regression coverage; static UI avoids expensive decorative animation. Existing application chunk advisory remains; no isolated voting frame-time or bundle benchmark. |
| Responsive design | 3/4 | Actual 320/390/707/1440px captures, long text, scrollable panels and fullscreen tested. Physical touch/zoom still require human evidence. |
| Theming | 3/4 | Voting surfaces consistently use approved light-theme tokens. Full theme switching and dark mode are outside this pinned design contract. |
| Implementation integrity | 3/4 | Product-specific invitation/privacy/result hierarchy and native canvas integration are coherent. Recovery failure currently retains loading copy. |
| **Total** | **15/20** | **Good within inspected scope; open runtime and human gates remain.** |

## Findings and disposition

### P1 — Unresolved runtime error blocks the full verification gate

Location: `tests/voting.spec.ts:155` (invited Editor join/repeat/refund/resume journey), WebKit cleanup. The full five-file run passed 77/78 cases; the failing case recorded a timer-request console error mentioning access-control checks. Original vote assertions reached cleanup. A focused instrumented replay passed and a controlled successful timer GET held across explicit reload produced a `cancelled` request without a console error. These observations do not establish the original failure's cause or justify suppressing it.

Impact: the required clean-runtime gate remains unsatisfied, with the user-facing effect of the intermittent error unknown. Owning integration investigation must establish the exact failing request and lifecycle before any correlated allowance or source repair. No WCAG violation is inferred. No skip, console suppression, completion or deferral was applied. This is an automation/integration finding, separate from the visual score.

### P2 — Failed loading also says “Loading voting…”

Location: `src/header/VotingControls.tsx:189` and `:201` (tooltip and absent-snapshot branch). Captures `UI-E8-error` and `E8-recovery-320` show the actionable failure message and Retry loading alongside “Loading voting…”. The trigger tooltip also retains loading text. The initial held-read capture shows retry while the loading status is present.

Impact: users can retry successfully, but the displayed status leaves it unclear whether a request is still progressing or awaits action. Category: implementation integrity / recovery-state clarity. No standards violation is asserted from this screenshot alone.

Recommended owning Plan 09-09 correction: render loading versus failed/retry copy from explicit request state, preserving missing-authority mutation guards and exact retry behavior; add a focused state assertion and refresh affected E8 captures. Suggested command: `$impeccable clarify`. The frozen candidate remains unchanged for this review; the issue is open and has no accepted deferral.

Counts: P0 visual findings 0; P1 runtime-gate findings 1; P2 visual findings 1; P3 findings 0. Outstanding human checks are evidence gaps rather than invented defects.

## Rendered observations

| Surface | Inspected evidence | Observation |
|---|---|---|
| E1 / E2 entry and setup | `UI-E1-overflow`, `UI-E2-populated`, `UI-E2-partial`, `voting-320/390/707/1440` | Expanded setup retains selected-card list, explicit participant allowance and fixed action footer. Invalid 100 remains editable with a visible field outline and whole-number guidance. Long content scrolls within the panel. |
| E3 invitation | `UI-E3-populated` | Explicit Join voting action precedes private ballot controls. Long card labels wrap/clamp with native disclosure. |
| E4 personal ballot | `UI-E4-populated`, `E3-E4-E5-owner/editor` | Remaining votes, privacy explanation, own counts and Add/Remove controls remain visually distinct. Owner and Editor screenshots show different own totals. |
| E5 card badges / observer | `E3-E4-E5-viewer`, recipient and result captures | Viewer sees an observation explanation and neutral eligible-card mark during voting; recipients see their own counts. Final aggregate three is consistent across roles. Selection handles and native toolbar remain visible. |
| E6 confirmation | `UI-E6-overflow`, `E6-cancel-confirmation` | End/reveal and cancel/discard consequences are distinct and wrap at 320px. Keep voting remains visible. Destructive cancel uses the danger token. |
| E7 results | `UI-E7-populated`, `voting-results-narrow`, all `E5-E7-results-*` | Aggregate ranks, zero-vote card retention and Locate card remain legible. Viewer has no writer-only New voting session action. |
| E8 recovery/access | `UI-E8-loading/error`, `E8-recovery-320`, `E8-read-access-loss` | Retry remains reachable; access removal replaces board content and focuses its heading. Mixed loading/error copy is recorded above. |
| Fullscreen / local tools | `voting-fullscreen-320/1440`, `comments-draft-restored` | Actual fullscreen flag and viewport recorded. Short fullscreen viewport uses scrollable ballot content. Returning to Comments preserves the synthetic draft and focus. |

Measured/source-backed styling: panel body is 14px/1.5 and heading 16px/1.25; confirmation heading is rendered at its existing larger dialog scale. Panel buttons and allowance inputs are at least 44px high. Checkbox labels provide the larger hit area; the native checkbox itself is 16px. Trigger/badges use the approved 40px fine-pointer size and 44px coarse-pointer rule. The 40px desktop exception is part of the approved contract and is not reported as a mobile failure.

Token contrast against white, calculated using sRGB relative luminance: ink `#171126` 18.35:1; muted `#6b6179` 5.82:1; accent `#6840e8` 6.02:1; field border `#91859f` 3.47:1; danger `#b12d52` 6.24:1. Disabled controls are visually muted. This sampling does not certify every inherited native-canvas color combination. Reduced-motion CSS keeps immediate state feedback and removes transitions/animation for these static controls.

## Remaining acceptance scope

Native Escape exited fullscreen in Firefox and WebKit. Chromium harness Escape retained fullscreen; API-exit cleanup passed separately. Firefox's configured 320px native fullscreen expands to a wider measured viewport, so that case proves fullscreen lifecycle, while the separate true 320px modal case proves narrow geometry. The HTML embeds Chromium screenshots only; the three-engine result is reported separately.

Native browser zoom, physical touch/mouse/keyboard interactions, assistive-technology review and the explicit final visual verdict remain Plan 09-12 work. Independent evidence review is pending. No phase completion SUMMARY has been written.

Recommended sequence: resolve the runtime gate with its owning integration evidence; address the P2 state-copy finding with `$impeccable clarify`; verify the affected states; finish with a bounded `$impeccable polish` review if visual fixes are made. These recommendations do not constitute accepted deferrals or authorization to advance the phase.
