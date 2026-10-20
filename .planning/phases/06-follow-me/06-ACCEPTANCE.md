---
phase: 06-follow-me
status: automated-gate-blocked
candidate: 9a0ea4a
product_candidate: 126ed71
test_candidate: e904a30
requirement: FOLLOW-01
human_acceptance: pending
---

# Phase 6 acceptance evidence

FOLLOW-01 remains open. This record covers the bounded candidate and retains the required native human gate.

## Candidate and execution boundary

Current candidate `9a0ea4a` contains product `126ed71` and test correction `e904a30`. Previous candidate `1ae4a49` contained corrected product/tests `126ed71`. Initial candidate `29116a3` contained product `287d175`; all failed results remain below. Existing uncommitted changes were preserved: roadmap and public documentation, application-assets/durability fixture code, collaboration/durability fixture code and load-test work. Thus browser evidence describes that working tree, rather than a clean checkout. Phase 6 source and its browser suites have no additional dirty changes.

Only one browser project and worker run at a time, with small synthetic contexts. Test ports 5493–5497 had no listeners before the first browser run. Fixture processes and contexts are owned by the runner. No packages were installed. No Phase 5 backlog 999.9–999.12 gate was run.

## Initial automated evidence — retained history

| Gate | Result | Timing |
|---|---|---|
| Client follow, presentation, live-source, mutation-guard and personal-history files | 55 passed / 0 failed | 900 ms runner |
| Server follow, presentation, collaboration-access and presence files, one worker | 41 passed / 0 failed | 3.05 s runner |
| Authenticated collaboration routes, `follow lifecycle\|presentation\|role` selector | 8 passed / 37 unrelated excluded / 0 failed | 3.35 s runner |
| Both TypeScript checks | Reused unchanged candidate passes from 06-06 | Prior execution |
| Chromium `@06-06-01\|@06-06-02` | Reused unchanged candidate 24 passed / 0 failed / 0 skipped | 2.0 min including setup |
| Phase 6 browser inventory | 44 cases in two files per project | Collection only |
| Chromium scoped presence tracer | 0 passed / 1 failed; 20 selected Phase 6 cases unrun in combined attempt | 23.8 s failed test; approximately 68 s first-to-final log write |
| Chromium independent Phase 6 core run | 0 passed / 1 failed / 19 unrun | 3.4 s failed test; approximately 47 s first-to-final log write |
| Firefox full Phase 6 selection, first-failure cap | 0 passed / 1 browser-launch failure / 43 unrun | Approximately 44 s first-to-final log write; no behavior assertions |
| WebKit full Phase 6 selection, first-failure cap | 0 passed / 1 missing-executable failure / 43 unrun | Approximately 50 s first-to-final log write; no behavior assertions |

Reused evidence is recorded in [06-06-SUMMARY.md](06-06-SUMMARY.md) (final candidate UI and static checks). Fresh client coverage includes the personal-history regression. Server authorization coverage includes fresh HTTP route assertions as well as registry contracts.

## Failed gates and retained evidence

- Presence: `@05-03-01 participant presence: tracer`, [collaboration-presence.spec.ts](../../../tests/collaboration-presence.spec.ts) (line 45 exact empty-roster assertion), expects `Only you are here.`. [Participants.tsx](../../../src/header/Participants.tsx) (line 92 approved empty-state copy) renders `Only you are here`. High confidence in this exact copy mismatch; the remaining tracer assertions did not execute.
- Chromium follow: `@06-02-01 D-01 D-02 D-04 D-06 Viewer source, contain camera, Stop and revision invariance`, line 14, fails retained-camera deep equality. Center remains `(600,200)`, zoom `1.0440276406712734` and width `1149.3948562783662`; height changes from `633.125` to `650.3659228441755` after Stop and later source movement. Cause is unproven; header-layout settling is a hypothesis. Neither a tolerance relaxation nor a product repair was attempted.
- Each run stops at its first failure. No automatic retry or skip was added. Original failed logs remain in ignored `.gsd/06-07-presence-failure.log` and `.gsd/06-07-chromium-phase.log`; Chromium failure context is retained in `.gsd/06-07-chromium-error-context.md`. The shared test-results directory is runner-managed and can be replaced by subsequent projects; these copied records preserve the evidence.
- The 20 initially unrun Phase 6 selections were attempted separately. After that first failure, 19 distinct core cases remain unrun in Chromium. The 24 unchanged UI cases remain covered by reused passing evidence. Overall Chromium Phase 6 disposition is therefore 24 passed, 1 failed and 19 unrun out of 44.
- The touch-pan and touch-pinch fixtures call `newCDPSession` at line 37. They require Chromium CDP; Firefox/WebKit cannot inherit Chromium gesture success. A portable native adapter or explicit supported-device disposition remains required.
- Firefox fails before the first scenario's assertions: the cached Firefox 1538 process exits 255 with `Couldn't load XPCOM.` This is an observed browser-launch failure; no application failure is inferred. No install, package substitution or repeat launch was attempted. Original log and context are retained in ignored `.gsd/06-07-firefox.log` and `.gsd/06-07-firefox-error-context.md`.
- WebKit fails before assertions because the configured cache lacks `webkit-2336/pw_run.sh`. Original log and context are retained in ignored `.gsd/06-07-webkit.log` and `.gsd/06-07-webkit-error-context.md`. No package or browser installation was attempted.
- All four browser runs built successfully before their failed scenario. Approximate log lifetimes above include build/startup and reporting; subtracting test duration gives roughly 44 seconds setup/reporting for each Chromium attempt. Build time was not independently instrumented. Final port check found no remaining listeners on 5493–5497.

Commands used: planned five client files together; planned four server files together with `--maxWorkers=1`; collaboration routes with `-t 'follow lifecycle|presentation|role'`; combined Chromium files with `--grep '@06-02|@06-03|@06-04|@06-05|@05-03-01'`; then the two Phase 6 files with `--grep '@06-02|@06-03|@06-04|@06-05'`; then all Phase 6 cases separately in `prod-firefox` and `prod-webkit`. Every browser execution used `--workers=1 --max-failures=1` and the installed external browser cache. Inventory used `--project=prod --list`. Raw logs are private ignored runtime artifacts; this document contains synthetic facts and repository-relative references only.

## Scoped correction and resumed acceptance

The authorized corrective task is complete in `126ed71`, with evidence in [06-follow-acceptance.md](../../debug/06-follow-acceptance.md) (resolved layout diagnosis, strict regression and restored runtime evidence). Status-strip measurements changed header padding and therefore the canvas rectangle. The correction anchors a bounded nonmodal strip below the header, preserves the editable toolbar gutter, removes geometry feedback and updates the stale presence expectation. Strict tests now compare the full pre-Stop camera and rectangle across eight widths, preserve independent Viewer/Editor cameras on invitation, and trial-click Hand at narrow widths.

Both typechecks and 55 focused client tests pass on the corrected candidate. The unchanged server implementation retains 41 planned plus 8 authenticated route passes. Six focused cases pass in each of Chromium, Firefox and WebKit (18 total); these overlap the final sweep and are not added to its unique-case totals. The earlier 46-case Chromium pass preceded the last toolbar-gutter adjustment and is historical evidence only.

The installed pinned Firefox 1538 and WebKit 2336 runtimes were restored to a fresh external cache during the corrective task. Original caches and failed-launch records remain preserved. No dependency versions changed.

The resumed sweep selects all 45 Phase 6 Chromium cases plus the presence tracer. Firefox and WebKit explicitly exclude `touch-pan|touch-pinch`, selecting the remaining 43 Phase 6 cases each. Their two native touch cases per engine remain pending device/human disposition; excluded cases are never counted as passes. All executions use one worker and a first-failure bound.

| Final-candidate gate | Result | Runner time including build/setup |
|---|---|---|
| Chromium `prod`, both Phase 6 files plus presence tracer, `--grep '@06-\|@05-03-01'` | 46 passed, zero failed/skipped | 3.8 min |
| Firefox `prod-firefox`, both Phase 6 files, `--grep-invert 'touch-pan\|touch-pinch'` | 37 passed, 1 failed, 5 unrun; two additional touch cases excluded and pending | 6.1 min |
| WebKit `prod-webkit`, same explicit exclusion | Full run not started after the new Firefox failure; 43 compatible cases unrun in this sweep, two touch cases pending | Not run |

Final logs are retained in ignored `.gsd/06-07-final-chromium.log` and corresponding engine files. Each test line retains its full identity, project and duration. Final-candidate results supersede initial failures only for the same executed behavior; original failures remain in the preceding historical section.

### Previous Firefox gate failure — retained history

`@06-06-02 E4 overflow` fails in [presentation.spec.ts](../../../tests/presentation.spec.ts) (line 236 fullscreen control boundary assertion). On the first requested width, 320 CSS pixels with requested height 900, `.presentation-fullscreen` has observed right edge `bounds.x + bounds.width = 1350`; the assertion requires `<= 305`. Actual fullscreen entry and focused Leave had passed immediately before this assertion. Actual `window.innerWidth`, screen dimensions and fullscreen-root dimensions were not captured. Cause remains unproven; requested viewport versus browser fullscreen dimensions is a hypothesis requiring a scoped diagnosis. No assertion was relaxed and no source repair or retry occurred in this acceptance run.

Exact installed-package invocation:

```sh
npm exec playwright test -- tests/follow-me.spec.ts tests/presentation.spec.ts \
  --project=prod-firefox --workers=1 \
  --grep-invert 'touch-pan|touch-pinch' --max-failures=1
```

The runtime used the freshly restored external cache. Failure report/context are preserved in ignored `.gsd/06-07-final-firefox.log` and `.gsd/06-07-final-firefox-error-context.md`. The failed case did not reach its screenshot statement. Remaining selected Firefox cases are E4 long-text and E5 loading/error/overflow/long-text; their current sweep results are unrun, not successful. WebKit retains its earlier six focused passes (five Phase 6 cases plus presence) at `126ed71`, without a full-sweep claim.

The automated gate is blocked. A temporary ignored native-review launcher was prepared but not started; human review is **not ready**. Final port inspection found no remaining listeners on fixture ports 5493–5499. Route the Firefox dimensional assertion to a scoped corrective diagnosis before resuming affected acceptance and human review.

## Native geometry correction and current continuation

Scoped diagnosis established Firefox's actual fullscreen root and inner viewport as 1366×768 while the requested emulated viewport remained 320×900. The control strip was correctly 16 pixels inside that actual root. Test correction `e904a30` records requested and actual geometry separately, verifies root/viewport agreement, actual fullscreen containment, vertical bounds, 15-pixel margins and horizontal content fit. Ordinary E3/E5 states still require the exact requested narrow viewport. Product source remains `126ed71`.

The exact corrected Firefox E4 overflow case and both typechecks passed during diagnosis. A separate adjacent E3 long-text case failed at the owner's fullscreen-entry predicate before reaching changed geometry code; that original result remains preserved in [06-follow-acceptance.md](../../debug/06-follow-acceptance.md) (scoped geometry diagnosis and adjacent-run limitation). The current full sweep checks its reproducibility. True 320/390-pixel native fullscreen remains pending manual/platform acceptance.

Current continuation runs Firefox 43, then WebKit 43, followed by the six affected Chromium E3/E4/E5 overflow/long-text cases. Chromium's prior 46-case pass retains unchanged-product coverage; changed geometry assertions require their own new pass. Two CDP touch cases per non-Chromium engine remain explicitly excluded and pending. No retry erases an initial failed attempt.

| Current candidate gate | Result | Time including build/setup |
|---|---|---|
| Firefox compatible cases | 43 passed, zero failures/skips; two native-touch cases excluded/pending | 6.6 min |
| WebKit compatible cases | 27 passed, 1 failed, 15 unrun; two native-touch cases excluded/pending | 3.7 min |
| WebKit exact failure reproduction with trace | 1 failed again; no behavior assertion failure | Separate bounded run |
| Chromium changed geometry assertions | Six cases unrun after reproduced WebKit blocker; earlier unchanged-product 46 passes retained | Not run |

The earlier E3 long-text native-entry failure did not recur in the complete Firefox sweep; its original failure remains recorded. Both E4 overflow and long-text pass with measured actual native fullscreen bounds. Firefox log: ignored `.gsd/06-07-geometry-firefox.log`.

### Reproduced WebKit protocol/console gate failure

`@06-05-01 D-11 native fullscreen exit during pending admission cannot activate later`, [presentation.spec.ts](../../../tests/presentation.spec.ts) (line 80 pending-admission exit scenario), reaches its teardown after behavioral assertions complete. The strict console check in [follow-me-fixtures.ts](../../../tests/follow-me-fixtures.ts) (line 23 owned-context error check) rejects `Failed to load resource: the server responded with a status of 409 (Conflict)`.

The original compatible sweep has 27 passes, one failure and 15 unrun selected cases. One exact reproduction with `--trace=on` fails the same way. Its network trace establishes this order: `POST …/live/presentation/cancel` returns 200, then the held `POST …/live/presentation/start` returns 409 with `{"code":"PRESENTATION_RETIRED"}`. This confirms a retired late admission response; the required treatment of its browser console error needs a scoped test/protocol diagnosis. No error filter, assertion relaxation, source change or automatic retry was introduced.

Exact reproduction:

```sh
npm exec playwright test -- tests/presentation.spec.ts --project=prod-webkit \
  --workers=1 --grep 'D-11 native fullscreen exit during pending admission' \
  --max-failures=1 --trace=on
```

Both WebKit runs used the freshly restored external cache. Preserved ignored artifacts: `.gsd/06-07-geometry-webkit.log`, `.gsd/06-07-webkit-admission-error-context.md`, `.gsd/06-07-webkit-reproduce.log`, `.gsd/06-07-webkit-reproduce-trace.zip`. The remaining 15 WebKit cases and six changed Chromium geometry assertions were not run after reproduction. The temporary human-review launcher remains unstarted. Human review is **not ready**; FOLLOW-01 and native acceptance remain open.

## Decision and threat traceability

Selectors below identify cases in [follow-me.spec.ts](../../../tests/follow-me.spec.ts) (native follow and navigation) and [presentation.spec.ts](../../../tests/presentation.spec.ts) (native admission, lifecycle and UI). Automated evidence alone leaves the human items pending.

| Decisions | Concrete automated evidence | Remaining boundary |
|---|---|---|
| D-01, D-02, D-04, D-06 | `@06-02-01`; `@06-03-01`; follow camera/topology server and client tests | Cross-engine and native review |
| D-03 | Ten `@06-02-02` gestures; `@06-05-01` manual leave | CDP touch is Chromium-only; physical touch/trackpad pending |
| D-05, D-07, D-08, D-09 | `@06-04-01`; presentation admission/fullscreen controller tests | Native supported-platform fullscreen and opt-in judgment |
| D-10 | `@06-04-02`; mutation-guard and personal-history tests | Native control visibility/focus |
| D-11, D-12 | `@06-05-01` pending native exit, refusal and manual leave; controller race permutations | Physical Escape and browser-owned exit |
| D-13, D-14 | `@06-03-02`, `@06-05-02`; authenticated lifecycle/role selector and authority registries | Human reconnection and protected replacement review |

| Threats | Concrete evidence |
|---|---|
| T-06-01, T-06-02 | [06-01-SUMMARY.md](06-01-SUMMARY.md) (29 named RED contracts and original 37-case inventory), current 44-case collection |
| T-06-03, T-06-04, T-06-05 | Follow camera/gestures tests, `@06-02-01/02`, unchanged durable revision and source-fencing assertions |
| T-06-06, T-06-07 | Follow topology/lifecycle and live-source tests, authenticated lifecycle selector, `@06-03-01/02` |
| T-06-08, T-06-09, T-06-10 | Presentation admission tests, mutation inhibition and history, `@06-04-01/02` |
| T-06-11, T-06-12 | Presentation races/authority and authenticated route selector, `@06-05-01/02` |
| T-06-13, T-06-14 | All 24 named `@06-06-01/02` UI cases, exact per-pair assertions in [06-06-SUMMARY.md](06-06-SUMMARY.md) (24-pair map) |
| T-06-15 | This revision-scoped record, retained failures/unrun scope, separately pending human gate |

All 24 UI pairs retain Chromium passes: E1 empty/loading/error/populated/partial/overflow/zero-one-many/long-text; E2 loading/error/overflow/long-text; and E3, E4, E5 loading/error/overflow/long-text. Each pair has the exact selector `@06-06-01 <pair>` for E1/E2 or `@06-06-02 <pair>` for E3/E4/E5. E3 error injects fullscreen refusal/absence; E4/E5 loading/error inject browser-exit delay/refusal after actual fullscreen entry. Other fullscreen assertions inspect the actual browser fullscreen root. None establish physical-device or human observation.

## Required human disposition

Pending on the exact candidate, with browser/platform and actual outcomes recorded:

1. Owner/Editor Start and Viewer Join enter actual fullscreen; presenter movement follows; each user's controls and native Escape leave with the current viewport retained.
2. Physical touch/trackpad pan and pinch detach and apply the same gesture.
3. Native 200% page zoom, keyboard avatar/disclosure separation, Stop/Leave return focus, long names and reachable controls.
4. Refused/unsupported fullscreen and failed exit retain truthful status and reachable exit.
5. Invitation, reconnection, cancellation and ended operations require deliberate participation; verify both descriptor-less prohibitions below.

The deterministic FOLLOW-01 probe remains **unclassified / unresolved / verification=null**. Explicit verifier/human disposition is still required. The two prohibitions from [06-05-PLAN.md](06-05-PLAN.md) (participation-control constraints) remain **flagged-unverified**: no silent enrollment/re-enrollment; no trapped or falsely active participation after exit refusal. Test passes do not dispose these rows.

Phase 5 retains its documented historical failures and deferred acceptance in backlogs 999.9–999.12. No Phase 6 result closes them.
