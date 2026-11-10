# Phase 9 native review refinements

Status: implementation and automated verification complete. Revised human acceptance remains open.

## Current outcome

- Header remains one row with responsive overflow controls.
- Voting provides an explicit invitation, compact icon-based controls, direct eligible-card voting, confirmed near-card counts, and a deliberate Vote/Edit switch. Dragging, resizing and text editing preserve vote intent; slow double-clicks respect the pinned native recognition interval.
- Formatting controls remain above vote indicators; counters clear rotation handles.
- N opens the sticky-note palette; multiline note edits retain scoped editing access and survive save, Undo/Redo and reload.
- The standalone comment button is removed. Contextual comment access and keyboard focus work for writers; Viewers use read-only context-menu access.
- Freehand reflects the active eraser glyph and tooltip.
- Final client tests: **476/476**, 43 files, 17.38 seconds. Both static checks pass.
- Browser functional coverage: **87 distinct cases pass across recorded batches**, including all three new header/voting/canvas journeys in Chromium, Firefox and WebKit. One intermittent WebKit cleanup console failure is retained with unknown cause; its bounded retry passes. Final strict UI matrix: **54/54 cases**, **150/150 required state/browser obligations**, zero reporter issues, 5.7 minutes.
- Human scope already recorded: **Chrome on macOS**. These implementation results do not imply approval of the revised candidate or close Phase 9.

## Human outcomes

The reviewer reports invitation participation works, Start/End works, Add/Remove works, native zoom and keyboard usability/dialog focus work, and shapes remain editable during voting. The reviewer confirmed Chrome on macOS. No additional native scope is inferred.

The reviewer reports no invitation notification, excessive voting-panel density, no direct shape voting, badges above menus and badge clicks without useful feedback. Additional issues: header grows vertically, duplicate standalone comment action, N invokes an unhelpful native Text preview, missing note shortcut, eraser tool retains freehand icon, and Enter in sticky-note text does not insert newlines during live editing.

## Authorized amendment and implementation plan

The user's review supersedes the earlier locate-first voting interaction. Preserve the approved storage, privacy, permissions, confirmed-count and uncertain-request rules.

| Work | Ownership | Required evidence |
| --- | --- | --- |
| Compact voting and direct canvas interaction | Voting controls, styles, badge projection and focused voting tests | Explicit invitation notice/Join; stationary eligible-shape and badge vote; confirmed counts/pending feedback; remove; Viewer denial; no drag/text-edit hijack; menu-over-badge stacking |
| Fixed-height responsive header | Header and dedicated responsive stylesheet/tests | One row at wide, 889, 707, 390 and 320 widths; overflow actions reachable; focus, role checks, fullscreen and single controller preserved |
| Canvas interaction repairs | Note/freehand/keyboard/live-input and comment-entry integration | N works outside typing; actual note Enter produces durable newline; eraser icon; toolbar/marker comments retained; standalone entry removed |

Implementation uses existing logo-derived design tokens, compact icons with accessible labels/tooltips, and consolidated controls. Direct canvas voting must retain deliberate Join and an explicit way to edit; drag/resize/double-click/text input cannot accidentally vote. Counts remain server-confirmed; pending or uncertain requests never appear acknowledged. Invitation notice must not auto-enroll or re-enroll participants.

Each owner establishes focused regressions before changes, preserves unrelated dirty work and records failures. Browser/server runs share one serialized lane. After source fixes: both static checks, relevant focused browser cases, voting/controller and affected collaboration checks, rendered desktop/narrow screenshots and bounded visual audit. Run wider affected voting/state gates where behavior changes warrant them. Preserve original automated and native evidence by revision. No source or UI approval is inferred from the earlier passing scope.

## Review gates

- Browser/platform recorded: Chrome on macOS.
- Verify all ten reported comments and invitation notice before returning revised candidate.
- Maintain current native review environment and report a reachable URL.
- Return revised visual/interaction candidate for scoped acceptance; do not close Phase 9 automatically.

## Verification history (retained)

- Fixed-height header browser regression passes in Chromium after correcting overflow focus and closed-container pointer interception. Header implementation commits: `5981b55`, `32783f3`, `823bc27`.
- Intermediate composed client suite: 468/468 tests across 42 files pass. Later source changes require their affected checks; this result is not the final candidate gate.
- Chromium voting refinement reaches explicit invitation handling, direct shape voting, acknowledged count updates and badge addition. Removal exposed interception by the native selection overlay; correction and repeat verification remain in progress.
- Four scoped comment checks pass: ordinary/live contextual entry, sending, and lost-response/newer-draft recovery. Sticky-note Enter still fails the stored-newline assertion; the failure is retained. Comment focus restoration passes after initiator capture, while keyboard reactivation needs further verification.
- Original rendered/full-suite results remain revision-scoped in the existing UI review. No current amendment is declared accepted from those earlier results.
- Voting correction `923f15a`: focused Chromium journey passes (12.7 seconds; 43.1 seconds including setup). It verifies invitation/dismissal without automatic Join, direct shape voting, held-request pending state and confirmed counts, badge add/remove, observer access, editing/drag/resize/double-click isolation, actual menu hit testing and compact-width badge alignment. Earlier failures revealed native selected-rectangle interception and inherited overlay pointer handling; both are retained in external test evidence. Cross-browser and broader amended-candidate checks remain pending.
- Canvas correction `eca4b18`: complete production Chromium journey passes in 6.3 seconds, covering N, actual typing, acknowledged first-line persistence, stored newline, continued typing, Undo/Redo, reload, Owner comment keyboard navigation, eraser glyph/title, and Viewer mutation refusal/context-menu comment access. The root cause was premature text-lease release during native note focus transitions; one-frame settlement retains only the same covered writable note session. Twenty-seven focused unit checks and both static checks pass. Independent read-only source review found no concrete blockers.
- Combined client suite after canvas corrections: 476/476 tests across 43 files pass. Browser/static evidence applies to the composed working tree, including preserved baseline changes; isolated commit trees were not independently browser-tested.
- Responsive header passes focused Chromium, Firefox and WebKit checks. Firefox also passes the focused native voting journey. WebKit exposed a delayed single-click vote after rapid double-click editing; cancellation is being corrected and verified. A proposed toolbar host pointer change proved ineffective and was reverted. The strict console failure from an earlier WebKit teardown remains retained with unknown cause.
- [09-NATIVE-VISUAL-REVIEW.html](09-NATIVE-VISUAL-REVIEW.html) (standalone synthetic render review) preserves the amended compact header, invitation, ballot and canvas-control captures. Final verification remains open.
- WebKit focused follow-up passes in 16.8 seconds: physical native transparency input changes the shape while overlapping the badge; both fast editing and a 450ms double-click preserve the vote count beyond the deferred-vote deadline. Native popover scrolling resolves the clipped control. The vote delay now follows the pinned canvas engine's 500ms multi-click recognition window, with pending votes canceled on editing/input. No pointer-host production workaround remains. Strict console checks pass in this run; earlier failures remain retained. Broader final regression is next.
- Follow-up commit `eb464c3` includes the delayed-vote cancellation/timing correction and physical-input regression. Final composed source SHA-256 at regression start: `a20b67bf5ce7cbfa2bfbfec32595ee71329d63a42bd9b7ebdede120c2dd148cd`; tracked source SHA-256: `9213aabf0da3a675addf8ef8ba5f9b9f68efd7c162d14c96a02ade928844781f`. The 87-case combined voting/header/canvas run is in progress with one worker. The independent review's slow-double-click finding is addressed by the pinned engine interval and actual 450ms editing regression.

- Broader regression first batch: 28 Chromium cases passed, then one legacy test still referenced the removed standalone comment button. The corrected toolbar-based case passes separately in 11.9 seconds. Selector-only commit `aabbea8` updates that workflow and the remaining UI-matrix reference. All 29 distinct Chromium cases are green across those runs; the original failure and 58 initially unrun cases remain recorded. The 58 Firefox/WebKit cases are running on the same production build.
- Final broader outcome: all **87 distinct cases** have passing results across the preserved runs: 29 Chromium, 29 Firefox, 29 WebKit. The Firefox/WebKit batch passed 55 cases, then the invited-Editor WebKit case reached cleanup and failed the strict console gate on a timer access-control error, leaving two cases unrun. A bounded retry of those final three cases passed in 44.0 seconds. The prior cleanup failure remains unresolved in cause; no suppression or causal explanation was introduced. This is combined distinct-case coverage, not one uninterrupted green 87-case run.
- UI-matrix candidate is `aabbea8`; tracked source SHA-256 `dc8a4c74e6cb26f8b3cb6f1b3081ccbda10c000c6beb385fd2208ef464017fb5`; composed source SHA-256 `4a61083eb7a5548171ea55e75fcf266857707f17e273a41d00ad6dda20dc0e07`. Strict UI verification is running against these frozen inputs.

## Final verification disposition

Final strict UI run at `7befc7d57b88c6d98025e3c3f8abecc4e5022ab5` passes **54/54** cases and **150/150** state/browser obligations with zero reporter issues. Tracked source SHA-256: `76b4615d7ba78def134ceddc0cad0a845894c864e386af80b80bc2f06bd25cac`; composed source SHA-256: `eaba56ee471313ef1d8aec1018014124cf942380fba1ceb127f2981e5ffd9778`. The reporter verifies the source remained unchanged during the run. Twelve focused responsive/fullscreen checks also pass across three engines.

The preceding UI attempts retain their failed evidence: an old hidden-trigger assumption, responsive Escape/fullscreen return-focus expectations, and an ambiguous submitted-comment/draft selector. Those test migrations preserve actual keyboard interaction and confirmed-message assertions. Product behavior remained unchanged during the final UI-test corrections.

The completed implementation addresses all ten reported browser comments and the missing invitation notice. Phase 9 remains at Plan 09-12 for revised human acceptance; no phase closure is inferred. Prior Chrome/macOS passes and all approved deferrals remain intact.

The saved visual export was opened at 1440px and 390px: all six embedded PNGs decode, no horizontal overflow or page errors occurred, and both saved renders were visually inspected. The local synthetic review launcher was exercised after the header adaptation: all three authenticated roles, participant/follow controls, voting views and recovery tab are ready. The review service returns HTTP 200. Operational URLs remain outside repository artifacts.

## Vote chip follow-up

The user requested removing duplicate expandable card labels, questioned the ineffective Vote/Edit distinction, and requested integrated vote controls. The disclosure is replaced by a single wrapping label. Vote/Edit is removed in favor of click-to-vote, drag-to-move and double-click-to-edit. A shared vector-icon capsule anchors beneath each eligible shape and is reused in ballot rows.

Verification is in progress. The first focused attempt encountered stale assertions for the removed visible count text and native editing console errors (`yText should be bind to yDoc`, document push conflicts). That run was interrupted to migrate assertions; its failures are retained as evidence, with no suppression. A follow-up uses isolated test ports after the interrupted run left a server bound. Historical broader results above describe the preceding candidate.

Follow-up evidence: client/server type checks and 37 focused voting unit tests pass. Six long-label, allowance, ballot and confirmation cases pass across Chromium, Firefox and WebKit. The native test now waits for confirmed save and focus in the actual shape text editor before typing; Chromium and WebKit pass the complete gesture/count/menu-overlay journey. A subsequent Firefox attempt timed out during invitation setup before the revised interactions; a bounded retry is running. The intermediate focus assertion mistakenly targeted the standalone text editor and was corrected to the shape editor. No console gate or behavior assertion was relaxed.

[09-VOTE-CHIP-REVIEW.html](09-VOTE-CHIP-REVIEW.html) contains standalone synthetic desktop/canvas/narrow captures. Visual inspection confirms a single readable label, the connected count capsule, rotation-handle clearance in the captured shape, and menu layering. The existing local review service responds successfully; its deployment coordinates remain external to these artifacts.

Final focused disposition: Firefox's bounded native retry passes in 15.3 seconds. All nine distinct affected browser cases have passing results across the retained runs (three per engine), including confirmed add/remove, private/observer behavior, no Vote/Edit toggle, drag/resize, fast and 450ms double-click editing, native-menu layering, and compact narrow rendering. This is combined coverage across runs; the failures above remain recorded. Phase 9 remains open for revised human acceptance.

### Manage voting polish

User-requested local refinement: compact icon/chevron disclosure, soft-violet End action, lighter danger-colored Cancel action, and an 8px gap with responsive wrapping. Existing labels, permission/pending gates and confirmations are preserved. Production build and type check pass. Live Chromium review at 1280px and 390px passes keyboard expansion, opening each confirmation, Escape dismissal with focus return, and no horizontal overflow. Both renders were visually inspected. [09-MANAGEMENT-POLISH.html](09-MANAGEMENT-POLISH.html) preserves the synthetic visual review. Phase acceptance remains open.

### Voting results polish — 2026-11-10

The user reported further visual issues in the ended-session panel instead of accepting Phase 9. The requested refinement now presents compact ranked rows with card names, violet totals, aligned borderless locate controls and a soft-violet new-session action. The existing success announcement receives compact semantic-success styling; labels, results, ties, deleted-card explanation, permissions and actions are preserved.

Production build/type check pass. Live synthetic Chromium checks at 1280px and 390px verify three result rows and totals, enabled locate actions, keyboard entry into new-session setup, return to results, and no horizontal overflow. Both captures were visually inspected. [09-RESULTS-POLISH.html](09-RESULTS-POLISH.html) preserves the visual evidence. Earlier browser matrices retain their original scope. Human acceptance remains pending after this correction.
