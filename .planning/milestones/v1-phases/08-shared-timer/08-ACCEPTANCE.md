# Phase 8 — Shared Timer acceptance

Status: accepted by the user on 2026-11-06.

## Approved behavior and evidence mapping

| Decision | Behavior | Owning evidence |
|---|---|---|
| D-01 | Owner/Editor control; Viewer reads | Timer server authorization tests; browser Viewer controls assertion |
| D-02 | One timer per board | Revision-conflict server tests; one visible fullscreen trigger |
| D-03 | Shared controls, first accepted revision wins | Two-writer browser flow; all-command server conflict matrix |
| D-04 | Starter can leave | Recovery browser: starter closes, another writer pauses and reloads |
| D-05 | One custom Minutes value; underlying 1 second–24 hour bounds retained | Responsive UI browser case and server bound checks |
| D-06 | Pause preserves remaining time | Server injected clock; browser pause/resume |
| D-07 | Adjustment preserves current state | Server transitions; two-writer remaining-time adjustment |
| D-08 | Stop/expiry returns to idle; explicit Restart previous timer retains original duration | Server transitions; browser Stop/Restart and expiry |
| D-09 | Header and fullscreen, responsive controls | UI case at 320/390/707/1440, actual fullscreen containment and focus return |
| D-10 | Centered dismissible completion, connected-participant start notice and personal opt-in sound | Completion unit tests; controlled browser audio acceptance/refusal and reduced motion |
| D-11 | Refresh, late join, cold restart | Cold child-server restart; reload and late-join browser cases; selected backup restore |
| D-12 | Estimated offline countdown and deliberate actions | Browser offline-event case, receipt interruption cases, lifecycle unit tests |

## Surface states

E1/E2: setup appears after authoritative empty state; busy actions are disabled; running and paused timers have shared controls; stopped and expired states return to setup with secondary Restart previous timer; Viewer sees state and personal preference. Popover bounds, keyboard dismissal, one visible fullscreen trigger and native presentation-root containment have focused browser evidence. E3: fixed-space warning, estimated countdown, dismissible centered completion, reduced motion and sound refusal have unit/browser evidence.

Automated audio uses controlled AudioContext implementations. Browser offline-event coverage is an explicit synthetic lifecycle event; it does not establish physical network interruption. Native sound, browser zoom, physical input and assistive technology retain their own review scope.

## Final verification ledger

- Full client: 415/415 passed (11.68 seconds on the final product source).
- First full server: 550 passed / 1 failed. Exact collaboration response assertion omitted the new timer field. Corrected the assertion explicitly; focused collaboration rerun: 45/45 passed. Complete rerun: 551/551 passed (164.10 seconds).
- Final three-engine timer matrix: 24/24 passed (2.3 minutes), eight cases each in Chromium, Firefox and WebKit. An earlier 24/24 run also passed before the last feedback refinements.
- Affected collaboration/presentation/comment browser regression: 25/25 passed (1.7 minutes); expected revocation denial checked explicitly, with three additional repeated passes.
- Both final TypeScript checks: passed.
- Impeccable detector: no mechanical findings. Rendered audit and confirmation complete: 15/20, two P3 maintenance findings. Narrow-header and field-affordance corrections pass 9/9 three-engine UI checks (1.3 minutes) on final source `e8ae219`. Full suites above precede this bounded CSS-only product follow-up.

## Native review checkpoint

Use the synthetic Owner, Editor and Viewer review windows. Report browser/platform and Passed, Failed or Untested for:

1. Start, pause, adjust, resume, Stop and Restart across writers; Viewer remains read-only.
2. Present/Join fullscreen, timer visibility and controls, Stop/Leave return.
3. Narrow window, keyboard focus/Escape, native 200% browser zoom and physical input where available.
4. Default-muted sound, deliberate opt-in, audible completion, independent participant preference, no old cue after reload/late join.
5. Disconnect/reconnect: estimated countdown, disabled changes, fresh action required after an uncertain response, no replay of old completion.

Confirm the uncertainty/no-automatic-replay dispositions or identify changes. Existing deferred WebKit comment-composer Undo remains backlog 999.16. No earlier deferred acceptance is reclassified by this phase.

## Native-review refinement update — 2026-11-06

The user requested revised timer tools, custom minutes, centered dismissible completion, start notifications and idle reset, plus a mind-map repair. [08-NATIVE-REFINEMENTS.md](08-NATIVE-REFINEMENTS.md) (revised behavior, current checks and retained failures) records the follow-up; [08-UI-SPEC.md](08-UI-SPEC.md) (amended UI contract) supersedes the earlier presentation of those controls. Earlier results above retain their original source scope. The revised experience is accepted under the final user disposition below.

## Final user acceptance — 2026-11-06

The user reported: “Everything works OK. I approve the refinements. Close Phase 8 and continue to the next phase.” This explicitly accepts the revised experience and authorizes phase closure on product commits `a7b190a` and `971eccd` with the preserved composed working tree.

The report is overall acceptance; it does not separately identify browser/platform or enumerate audible output, physical input and native zoom observations. Preserve that scope rather than infer additional platform coverage. Existing automated and visual evidence remains recorded by source revision. Phase 8 and TIMER-01 are accepted; earlier backlog deferrals, including 999.16, remain unchanged.
