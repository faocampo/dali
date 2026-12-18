---
phase: "06"
slug: "follow-me"
status: accepted-with-recorded-deferrals
nyquist_compliant: false
wave_0_complete: true
created: "2026-10-20"
---

# Phase 06 — Validation Strategy

> Execution evidence for FOLLOW-01. Plans 06-01–06-06 have completion summaries. Wave 0 artifacts and collection evidence exist; the user passed native Chromium/macOS acceptance. Final cross-engine amendments pass their scoped checks; remaining native-platform limits are tracked explicitly. Current results and unresolved items are recorded in [06-ACCEPTANCE.md](06-ACCEPTANCE.md) (exact-candidate acceptance evidence).

## Current execution disposition

Plans 06-01–06-06 completed their assigned checks as documented in their summaries. The per-task map below retains the planned commands and records their current execution disposition; the acceptance record supplies exact test identities and retained failures.

| Tasks | Execution status |
|---|---|
| 06-01-01/02 | Complete: 29 named RED contracts, seven artifacts and 37 original browser cases; corrected suite has 45 Phase 6 cases |
| 06-02-01/02 | Complete: ordinary-follow/navigation implementation and Chromium evidence |
| 06-03-01/02 | Complete: graph/session retirement and authenticated authority evidence |
| 06-04-01/02 | Complete: admission, native Start/Join and editing inhibition evidence |
| 06-05-01/02 | Complete: cancellation/authority evidence; both global prohibitions explicitly confirmed by the user on 2026-10-20 |
| 06-06-01/02 | Complete: all 24 UI pairs pass in Chromium at product `287d175`; both typechecks pass |
| 06-07-01 | Product f69d677 / test 47108b7: 66 client, 87 scoped server, both typechecks, 63 broad Chromium scenarios and affected confirmations pass. Firefox/WebKit each have 46 compatible cases with composed passing evidence; original failures retained |
| 06-07-02 | User passed all four native groups and both prohibitions in prepared Chromium windows on macOS. Native Firefox/Safari and physical-touch-specific observations remain unreported and are explicitly deferred to 999.13 by the user on 2026-10-21 |

Pure focused feedback measured 900 ms client, 3.05 s planned server and 3.35 s scoped route selector. Chromium UI evidence retained from 06-06 took 2.0 minutes including setup. Browser and build startup are outside the pure-feedback target.

Initial retained-viewport, presence-copy and runtime failures were repaired in the separate scoped correction `126ed71`; [06-follow-acceptance.md](../../../debug/06-follow-acceptance.md) (resolved diagnosis and strengthened regression) preserves their evidence. Original 06-07 failures remain in the acceptance record. Chromium/macOS physical trackpad, real page zoom and fullscreen/control judgments passed human review; native Firefox/Safari and physical-touch-specific observations remain unreported; `nyquist_compliant` stays false while required sampling is incomplete.

## Test Infrastructure

| Property | Value |
|---|---|
| **Framework** | Existing Vitest 4.1.11; Playwright declared ^1.62.1 |
| **Config files** | `vite.config.ts` for client tests; `vitest.server.config.ts` for server tests; `playwright.config.ts` for browser projects |
| **Quick run command** | `npm test -- src/canvas/account/follow.test.ts src/canvas/account/presentation.test.ts` — proposed Wave 0 files |
| **Server run command** | `npm run test:server -- server/boards/follow.test.ts server/boards/presentation.test.ts --maxWorkers=1` — proposed Wave 0 files |
| **Full Phase 6 suite command** | Run the quick and server commands, then `npm run test:browser -- tests/follow-me.spec.ts tests/presentation.spec.ts --project=prod --workers=1`; repeat the browser command sequentially for `prod-firefox` and `prod-webkit` |
| **Static checks** | `npm run typecheck` and `npm run typecheck:server`; build once per relevant final candidate |
| **Estimated runtime** | Unmeasured. Pure feedback target under 30 seconds; native integration includes build/startup and uses a separately measured budget |

Sources: [package.json](../../../../package.json) (dependency versions and scripts), [vite.config.ts](../../../../vite.config.ts) (client test discovery), [vitest.server.config.ts](../../../../vitest.server.config.ts) (server test discovery), [playwright.config.ts](../../../../playwright.config.ts) (serialized browser projects), and [06-RESEARCH.md](06-RESEARCH.md) (source-verified architecture and validation rationale).

## Sampling Rate

- **After every task commit:** Run the relevant focused unit/server command and affected typecheck. Each plan must select the exact test matching its change.
- **After every plan wave:** Run accumulated Phase 6 unit/server coverage and the wave's changed native browser surfaces.
- **Before `$gsd-verify-work`:** Run both typechecks, relevant build, and all Phase 6 browser suites sequentially across the three production projects. Require green Phase 6 acceptance coverage and report any failures explicitly.
- **Max feedback latency:** Target 30 seconds for pure unit/server feedback; measure and report actual duration. Browser verification is a separate integration gate.
- **Resource boundary:** One browser worker, one project at a time, small two/three-context scenarios. Check test-port ownership and clean up only owned processes/contexts.

Phase 5 backlogs 999.9–999.12 remain deferred by user direction. Do not run the broad repository browser matrix, heavy-load suite, parked roster-overflow check, parked measurement gate, or remaining Phase 5 acceptance sweep as part of this contract. Scoped tests of changed Phase 6 surfaces do not claim closure of those backlogs. Source: [06-CONTEXT.md](06-CONTEXT.md) (approved phase scope and deferrals).

## Per-Task Verification Map

All new test paths are explicit Wave 0 outputs in 06-01. Threat references match the phase-unique PLAN registers. A passing inventory/RED scaffold result proves readiness only; later tasks must make their assigned behavior green.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---|---|---|---|---|---|---|---|---|---|
| 06-01-01 | 06-01 | 0 | FOLLOW-01 | T-06-01, T-06-02 | Collected synthetic contracts distinguish named missing behavior from setup failure | unit/server RED | `npm test -- src/canvas/account/follow.test.ts src/canvas/account/presentation.test.ts`; `npm run test:server -- server/boards/follow.test.ts server/boards/presentation.test.ts --maxWorkers=1` | ✅ exists | ✅ passed; see current evidence |
| 06-01-02 | 06-01 | 0 | FOLLOW-01 | T-06-01, T-06-02 | Native observations, owned teardown and labeled mocked-fullscreen cases | inventory | `npm exec playwright test -- tests/follow-me.spec.ts tests/presentation.spec.ts --project=prod --list` | ✅ exists | ✅ passed; see current evidence |
| 06-02-01 | 06-02 | 1 | FOLLOW-01 | T-06-03, T-06-04 | Validated camera, Viewer publication, same-board identity and real native tracer | unit/browser | `npm test -- src/canvas/account/follow.test.ts -t camera`; `npm exec playwright test -- tests/follow-me.spec.ts --project=prod --workers=1 --grep @06-02-01` | ✅ exists | ✅ passed; see current evidence |
| 06-02-02 | 06-02 | 1 | FOLLOW-01 | T-06-05 | Provenance-aware detach before manual delta; resize/remote preserved | unit/browser | `npm test -- src/canvas/account/follow.test.ts -t gestures`; `npm exec playwright test -- tests/follow-me.spec.ts --project=prod --workers=1 --grep @06-02-02` | ✅ exists | ✅ passed; see current evidence |
| 06-03-01 | 06-03 | 2 | FOLLOW-01 | T-06-06 | Atomic cycle rejection, canonical root, pinned sessions and every-path retirement | server/browser | `npm run test:server -- server/boards/follow.test.ts -t topology --maxWorkers=1`; `npm exec playwright test -- tests/follow-me.spec.ts --project=prod --workers=1 --grep @06-03-01` | ✅ exists | ✅ passed; see current evidence |
| 06-03-02 | 06-03 | 2 | FOLLOW-01 | T-06-07 | Fresh session/read authority before snapshots and scope-safe parsing | server/browser | `npm run test:server -- server/boards/follow.test.ts -t lifecycle --maxWorkers=1`; `npm exec playwright test -- tests/follow-me.spec.ts --project=prod --workers=1 --grep @06-03-02` | ✅ exists | ✅ passed; see current evidence |
| 06-04-01 | 06-04 | 3 | FOLLOW-01 | T-06-08, T-06-10 | One writer presenter, attempts, expiry, stale stop and exact Join | server integration | `npm run test:server -- server/boards/presentation.test.ts -t admission --maxWorkers=1` | ✅ exists | ✅ passed; see current evidence |
| 06-04-02 | 06-04 | 3 | FOLLOW-01 | T-06-09 | Real activation plus authority, safe editor completion and composable inhibition | unit/browser | `npm test -- src/canvas/account/presentation.test.ts -t fullscreen`; production presentation selectors @06-04-01 and @06-04-02 in 06-04-PLAN.md | ✅ exists | ✅ passed; see current evidence |
| 06-05-01 | 06-05 | 4 | FOLLOW-01 | T-06-11 | Attempt/root fencing and immediate logical exit with truthful recovery | unit/browser | `npm test -- src/canvas/account/presentation.test.ts -t races`; `npm exec playwright test -- tests/presentation.spec.ts --project=prod --workers=1 --grep @06-05-01` | ✅ exists | ✅ passed; see current evidence |
| 06-05-02 | 06-05 | 4 | FOLLOW-01 | T-06-12 | Access/session loss removes protected names and cannot restore editing | unit/server/browser | `npm run test:server -- server/boards/presentation.test.ts -t authority --maxWorkers=1`; `npm test -- src/canvas/account/presentation.test.ts -t authority`; `npm exec playwright test -- tests/presentation.spec.ts --project=prod --workers=1 --grep @06-05-02` | ✅ exists | ✅ passed; see current evidence |
| 06-06-01 | 06-06 | 5 | FOLLOW-01 | T-06-13, T-06-14 | E1/E2 twelve states, names, focus and reachable controls | browser | `npm exec playwright test -- tests/follow-me.spec.ts --project=prod --workers=1 --grep @06-06-01` | ✅ exists | ✅ passed; see current evidence |
| 06-06-02 | 06-06 | 5 | FOLLOW-01 | T-06-13, T-06-14 | E3/E4/E5 twelve states, safe fullscreen exits and neutral replacement | browser/static | `npm exec playwright test -- tests/presentation.spec.ts --project=prod --workers=1 --grep @06-06-02`; `npm run typecheck` | ✅ exists | ✅ passed; see current evidence |
| 06-07-01 | 06-07 | 6 | FOLLOW-01 | T-06-15 | Exact candidate and bounded evidence, preserved failed/unrun scope | aggregate | Exact sequential commands in 06-07-PLAN.md, including both typechecks, all Phase 6 files and scoped existing regressions | ✅ exists | ✅ bounded automated gate passed; retained failures in acceptance record |
| 06-07-02 | 06-07 | 6 | FOLLOW-01 | T-06-15 | Actual native behavior and participation control explicitly accepted | native human + inventory | `npm exec playwright test -- tests/follow-me.spec.ts tests/presentation.spec.ts --project=prod --list`; explicit human outcome | ✅ exists | ✅ scoped review and automated follow-up accepted; other native platforms deferred to 999.13 |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

## Wave 0 Requirements

- [x] Create camera math/sequence tests in `src/canvas/account/follow.test.ts`, with unequal viewport aspect ratios, outer scale, clamping, target disappearance and duplicate updates.
- [x] Create `server/boards/follow.test.ts` for exact-key validation, same-board fences, two/three-node cycles, concurrent edge requests, Viewer publication and multiple sessions.
- [x] Create `server/boards/presentation.test.ts` for concurrent writer claims, Viewer denial, permission downgrade, disconnection, expiry, idempotent attempts and stale release.
- [x] Create `src/canvas/account/presentation.test.ts` with an injected fullscreen adapter and deferred responses covering every cancellation/order permutation.
- [x] Create `tests/follow-me.spec.ts` and `tests/presentation.spec.ts` using existing synthetic account contexts and native viewport observations.
- [x] Add targeted mutation inhibition checks with an active editor and pending saves; preserve existing recovery semantics.
- [x] Include actual fullscreen activation/exit checks separately from mocked API rejection checks.
- [x] Record viewport before/after detach, transport publication counts, unchanged durable revision, focus destination and cleanup.
- [x] Planner assigns final task IDs, waves, threat mappings and exact test selectors; each runnable PLAN command has an observable `fails_when` sibling. Wave 0 RED commands explicitly require named missing-capability failures.

No framework installation is planned. Existing source fixtures are documented in [06-RESEARCH.md](06-RESEARCH.md) (integration inventory and current test infrastructure).

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|---|---|---|---|
| Browser/OS fullscreen entry, native Escape, exit failure recovery | FOLLOW-01 / D-05, D-09–11 | Headless and mocked fullscreen cannot establish the actual supported browser/OS experience | In each supported native browser, activate Start and Join with real controls; verify full screen, persistent Stop/Leave, native exit, and truthful refusal/unsupported state where applicable |
| Native touch and trackpad pan/pinch | FOLLOW-01 / D-03 | Synthetic events cover logic but may not reproduce platform gesture dispatch | Follow, then pan/pinch; confirm immediate detach and continuation of that gesture; presenter retains navigation |
| Native 200% page zoom and keyboard focus | FOLLOW-01 / approved accessibility contract | Browser-native zoom and OS focus need actual interaction evidence | Verify avatar/disclosure separation, Stop/Leave visibility, wrapping, focus restoration and permission-replacement focus |

Manual acceptance is recorded independently from automated passes; unsupported browser behavior must use the approved failure path rather than being counted as successful fullscreen participation.

## Validation Sign-Off

- [x] All tasks have `<automated>` verification or Wave 0 dependencies
- [x] Sampling continuity: no three consecutive tasks without automated verification
- [x] Wave 0 covers all missing references
- [x] No watch-mode flags
- [x] Pure feedback latency measured against the 30-second target
- [x] Browser gates run sequentially within the declared resource boundary
- [x] Phase 5 deferred verification provenance retained
- [ ] Real fullscreen/manual acceptance recorded
- [ ] `nyquist_compliant: true` set only after validation requirements are satisfied

**Current disposition:** all 24 UI state pairs are mapped in [COVERAGE.md](COVERAGE.md) (multi-source/UI/probe audit). The user explicitly confirmed both descriptor-less participation prohibitions and passed the prepared Chromium/macOS native review. The final verifier must disposition the original unclassified FOLLOW-01 fallback and remaining platform evidence; ordinary test passes do not resolve those judgments.

## Validation Audit 2026-10-21

| Metric | Count |
|---|---|
| Gaps found | 4 |
| Resolved | 3 |
| Escalated | 1 |

The three resolved gaps are the independently reviewed presentation lifecycle defects CR-01–CR-03. The remaining aggregate gap is native-platform acceptance beyond the user's prepared Chromium/macOS review. The two user-requested visual amendments are implemented and tested; they are not counted as unresolved lifecycle gaps. This audit does not convert native Firefox/Safari or physical-touch exclusions into passing results.

## Scoped regression disposition

The approved 06-07 contract limits prior-phase regression to the changed presence, personal-history and authority seams. The current evidence includes all five personal-history cases, live-source and mutation-guard coverage, the complete collaboration route suite, collaboration-access and presence server suites, and the Chromium presence/UI regressions. This explicit phase scope takes precedence over a repository-wide regression sweep. Phase 5 backlogs 999.9–999.12 remain deferred, with their original failures and unrun cases preserved. No full-milestone regression claim is made.

## User closure decision — 2026-10-21

The user explicitly accepted the scoped prepared-Chromium/macOS human review together with the final automated follow-up, deferred remaining native browser/touch checks, accepted the unavailable original early test-discovery log as a historical evidence limitation, and authorized continuing to Phase 7.

This closes active Phase 6 acceptance on product `f69d677` with test follow-up `47108b7`. The final amendments are accepted through their recorded automated checks; no new human observation of those commits is asserted. Native Firefox/Safari and remaining physical-touch coverage stay unverified in backlog 999.13. The missing original Wave 0 collection/RED output remains unavailable; test-first commits and current collected behavior evidence are preserved, and this historical claim is not relabeled as proved.

This explicit scope amendment supersedes the earlier blocking native-platform/provenance disposition for active Phase 6 completion. Both participation prohibitions remain human-confirmed. Prior failures, the unproven original WebKit metadata-request console error, UI advisories and Phase 5 backlogs 999.9–999.12 retain their recorded scope.

`nyquist_compliant` remains false because the original full native/device sampling is incomplete. This is retained validation debt under explicit user acceptance, not an undisclosed Phase 6 blocker.
