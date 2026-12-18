# Roadmap: Dali

## Milestones

- ✅ [v1 · Dali initial release](milestones/v1-ROADMAP.md) — 17 phases and 122 plans archived with approved limitations on 2026-12-18.

## Backlog

### Phase 999.2: Step-by-step onboarding tutorial (BACKLOG)

**Goal:** Help new users discover Dali's features through a guided, step-by-step onboarding tutorial.
**Requirements:** TBD
**Plans:** 0 plans

**Captured context:** Introduce system features through a sequence of tutorial steps. Feature coverage, step order and tutorial interactions will be defined during planning.

Plans:

- [ ] TBD (promote with $gsd-review-backlog when ready)

### Phase 999.3: Assistive-technology acceptance (BACKLOG)

**Goal:** Validate screen-reader speech and interaction through login/recovery, board library, sharing, destructive confirmation and copy progress.
**Requirements:** Follow-up acceptance for Phase 3; preserve current accessibility implementation and automated checks.
**Plans:** 0 plans
**Captured context:** Deferred by the user on 2026-09-24 from UAT item 5. Record actual assistive technology and browser, spoken names/state/errors/progress, focus containment and return. Resume when a screen-reader testing session is available. This is an approved deferred follow-up, not a current Phase 3 blocker.

Plans:

- [ ] TBD (promote with $gsd-review-backlog when ready)

### Phase 999.4: Actual Okta-compatible provider acceptance (BACKLOG)

**Goal:** Complete real-provider configuration and acceptance when operator access becomes available.
**Requirements:** Deferred real-provider portion of AUTH-01; the generic OIDC implementation and synthetic validation remain in place.
**Plans:** 0 plans
**Captured context:** User postponed this work on 2026-09-24 because Okta access is unavailable. Resume docs/access-acceptance.md A1–A9 with operator-managed registration, membership policy and claims. Keep all settings, identities and protocol evidence outside the public repository. No real-provider compatibility acceptance is claimed until this follow-up passes.

Plans:

- [ ] TBD (promote with $gsd-review-backlog when ready)

### Phase 999.5: Third-party branding and material cleanup (BACKLOG)

**Goal:** Read [LEGAL_REVIEW.md](../LEGAL_REVIEW.md) (legal analysis supplied for cleanup planning), then use its findings to identify and clean references to third-party material, brands and names that could confuse the origin of Dali's work, including references to Miro.
**Requirements:** TBD
**Plans:** 0 plans

**Captured context:** Inventory affected code, documentation, UI text, examples and assets; propose and implement the appropriate removal, replacement or clarification based on the review. Treat the review as analysis input and reconcile its recommendations with the user's instructions and applicable upstream notice requirements.

**Explicit constraints:**

- Obtain the user's confirmation before deleting any file. Present the exact proposed file deletions and reasons for review.
- Preserve Dali's name and logo. The user states they created both using AI and asserts copyright protection for them; retain this as user-provided ownership context.
- Preserve required upstream licenses, copyright notices and attribution. Surface any conflict between a proposed cleanup and those obligations before changing the affected notice.
- Keep this work in the backlog until promoted; capture does not authorize cleanup execution or file deletion.

Plans:

- [ ] TBD (promote with $gsd-review-backlog when ready)

### Phase 999.6: Independent storage and capacity validation (BACKLOG)

**Goal:** Validate independent live/backup failure domains and sufficient storage capacity for the configured backup retention policy on operator-managed infrastructure.
**Requirements:** Deferred infrastructure-validation portions of OPS-01 and OPS-02; existing local deployment, backup and recovery behavior remains in scope.
**Plans:** 0 plans
**Captured context:** User postponed this validation on 2026-09-27 after accepting the local Kubernetes results. Separate local PV directories share one Docker host/backing volume. The measured 30-day full-backup forecast at 15-minute cadence with 25% headroom is approximately 500 GiB, versus the synthetic backup claim's nominal 100 GiB. Physical failure-domain independence and retention capacity remain unverified.
**Resume trigger:** Promote when the target deployment storage topology and capacity are available for validation. Keep operator settings and operational evidence outside the public repository. This follow-up is deferred from active Phase 4 acceptance; preserve the local recovery evidence and the separately resolved native Viewer rendering finding (WINDOWS 22).

Plans:

- [ ] TBD (promote with $gsd-review-backlog when ready)

### Phase 999.7: WebKit Save Details request-lifecycle fix (BACKLOG)

**Goal:** Eliminate unexpected image-fetch and session-fetch errors in the 50-image Save Details scenario and restore passing evidence for all recovery UI predicates in WebKit.
**Requirements:** Deferred regression follow-up for SAVE-02, originating from G-04-38 / plan 04-17.
**Plans:** 0 plans
**Captured context:** User explicitly moved the remaining fix to the backlog and validated Phase 4 on 2026-09-29. Complete run at `3e9d68b71290988112a51742d227b6fbdf795d9c`: 2,051/2,052 passed, one WebKit failure, zero skips/retries. The failing case is `tests/recovery-ui-matrix.spec.ts:233`; unexpected blob-read and recovery session-read errors remain unresolved. Chromium and Firefox supply 36/36 predicates; WebKit supplies 31/36 passing predicates.
**Acceptance:** Diagnose the request/promise lifecycle with retained stacks, add a focused reproducer, correct the responsible boundary, and pass the strict full regression with all 36 recovery predicates in each production engine. Preserve pending work, authorization and acknowledgment semantics. Do not suppress errors, weaken assertions, or claim the earlier run passed.
**Resume trigger:** Promote explicitly for a stabilization pass. This approved deferral no longer blocks Phase 4 acceptance or Phase 5 planning.
**Evidence:** [04-17 diagnosis](milestones/v1-phases/04-durable-boards-and-recovery/04-17-DIAGNOSIS.md) (observed failures and tested corrections).

Plans:

- [ ] TBD (promote with $gsd-review-backlog when ready)

**Retired Phase 5 items (2026-12-18).** The user discarded 999.9. Roster resize (999.10) and writable measurement (999.11) passed targeted replays. Scoped human acceptance closed 999.12. See [Phase 5 verification](milestones/v1-phases/05-real-time-collaborative-editing/05-VERIFICATION.md) for evidence and limitations. These identifiers remain reserved.

### Phase 999.13: Follow Me native browser and touch validation (BACKLOG)

**Goal:** Complete remaining native-platform observations for Follow Me and presentation on the then-current candidate.
**Requirements:** Deferred native-browser/device sampling for FOLLOW-01.
**Plans:** 0 plans
**Disposition:** On 2026-10-21 the user accepted Phase 6's scoped prepared-Chromium/macOS human review and final automated follow-up, deferred remaining native browser/touch checks, and authorized Phase 7. Original historical collection-log unavailability is an accepted evidence limitation, not a claim of recovered proof.
**Evidence:** [06-ACCEPTANCE.md](milestones/v1-phases/06-follow-me/06-ACCEPTANCE.md) (direct human outcomes, final candidate, composed automated runs and original failures). Native Chromium/macOS trackpad, 200% page zoom, fullscreen controls and participation judgments passed before the final amendments; the user accepted the automated amendment checks. Native Firefox/Safari and remaining physical-touch observations remain unreported. Two synthetic CDP touch cases per non-Chromium engine remain excluded.
**Resume trigger:** Explicit native-platform validation with supported browsers and applicable physical input devices available.
**Acceptance:** Record exact candidate/browser/OS and actual Start/Join fullscreen, controls/Escape, retained view, physical pan/pinch, 200% native zoom, focus/tooltips, truthful exit recovery and explicit re-entry. Mark unsupported or unrun cases explicitly. Preserve previously accepted outcomes and failures; automation alone does not prove native OS interaction.
**Scope:** This follow-up is excluded from active Phase 6 acceptance and does not reopen the accepted implementation or Phase 5 deferrals.

Plans:
- [ ] TBD (promote with $gsd-review-backlog when ready)

### Phase 999.16: WebKit comment-composer Undo behavior (BACKLOG)

**Goal:** Diagnose and correct the comment-composer Undo behavior observed in WebKit without weakening native editing, canvas isolation or draft preservation.
**Requirements:** Deferred keyboard verification portion of COMMENT-01, Plan 07-10.
**Plans:** 0 plans
**Disposition:** On 2026-10-30 the user explicitly deferred this issue and authorized continuing remaining Phase 7 acceptance. Both 390px and 1440px keyboard cases fail at `tests/comments-ui.spec.ts:137`: after deleting the last character and performing one Undo, the reply textarea becomes empty instead of restoring the complete multiline text. Chromium and Firefox pass the same checks. Cause remains unresolved after bounded repairs; native Safari/physical-input comparison remains unverified.
**Evidence:** [07-10 execution record](milestones/v1-phases/07-entity-comments/07-10-EXECUTION.md) (failed experiments and current 7/9 focused revalidation). Preserve the original assertions and failed results.
**Acceptance:** Establish the cause with application/plain-textarea comparisons, verify native editing and Undo/Redo without modifying canvas content or sending drafts, then pass the original cases in both layouts and relevant cross-browser regressions.
**Scope:** Only these two known Undo failures are deferred. Remaining Phase 7 automated acceptance, visual review and mandatory human judgments remain required. A deferred result does not count as a pass.

Plans:
- [ ] TBD (promote with $gsd-review-backlog when ready)

### Phase 999.17: Voting native browser and coexistence acceptance (BACKLOG)

**Goal:** Complete the native voting checks excluded from the accepted Phase 9 review.
**Requirements:** Deferred native-platform sampling for VOTE-01–VOTE-04.
**Plans:** 0 plans
**Disposition:** On 2026-11-10 the user explicitly accepted the reviewed Chrome/macOS scope and deferred remaining native checks while authorizing continuation. Native fullscreen Escape, timer/comments coexistence and unreviewed native browser/touch checks remain unverified. Earlier successful native outcomes and automated results retain their recorded revision scope.
**Evidence:** [09-ACCEPTANCE.md](milestones/v1-phases/09-voting/09-ACCEPTANCE.md) (exact response, accepted candidate and deferred scope).
**Acceptance:** On the then-current candidate, record browser/OS/input device and verify native fullscreen Escape, reachable timer/comment/voting controls, physical interaction and applicable remaining native-browser/touch cases. Preserve original failures and distinguish automation from actual native observations.

Plans:
- [ ] TBD (promote with $gsd-review-backlog when ready)


### Phase 999.18: WebKit template recovery refresh failures (BACKLOG)

**Goal:** Resolve five strict-browser failures remaining after the complete Plan 10-09 retry.
**Requirements:** Deferred recovery verification portion of TPL-02; whole Phase 10 acceptance remains open.
**Plans:** 0 plans
**Disposition:** On 2026-11-12 the user authorized one complete repair/reverification cycle, documentation of all probes and fixes, and deferral of residual bugs followed by the next stage. The final candidate `589838c` passed 133/138 (Chromium 46/46, Firefox 46/46, WebKit 41/46), zero skipped.
**Cases:** Create-before-commit refresh, create-after-commit refresh, replace-before-commit refresh, replace-after-commit refresh, and delete-after-commit refresh. The first four report operation-status access-control console errors; deletion reports a blob-resource error and voting-participants access-control error. Root causes remain unresolved.
**Evidence:** [10-09-EXECUTION.md](milestones/v1-phases/10-reusable-product-and-roadmap-templates/10-09-EXECUTION.md) (complete probes, exact test identities, attempted fixes and retained failures). Unchanged focused probe 19/24, modified probe 20/24, full retry 133/138. Status-response completion barrier and preview detach-before-revoke did not eliminate the failures.
**Acceptance:** Preserve all original identity/account/digest, exactly-once and strict-console assertions; trace actual request/abort/document and blob ownership, pass the five unchanged scenarios and complete three-engine 138-case regression with zero unexpected errors. No blanket console suppression.
**Scope:** These five cases alone are deferred. Successful reruns of the prior Chromium seed timeout and Firefox tab race do not prove their historical causes. Actual backup/restore validation proceeds in Plan 10-10.

Plans:
- [ ] TBD (promote with $gsd-review-backlog when ready)


### Phase 999.19: Firefox exits fullscreen when template detail closes (BACKLOG)

**Goal:** Preserve native fullscreen through template detail closure and verify subsequent capture/insertion in Firefox.
**Requirements:** Deferred fullscreen portion of Plan 10-11 interaction acceptance; final Phase 10 verification remains required.
**Plans:** 0 plans
**Disposition:** On 2026-11-13 the user explicitly requested adding this issue to the backlog and continuing final Phase 10 verification.
**Evidence:** [10-11-EXECUTION.md](milestones/v1-phases/10-reusable-product-and-roadmap-templates/10-11-EXECUTION.md) (complete probes and exact residual). Final full interaction gate 17/18: Chromium 6/6, Firefox 5/6, WebKit 6/6. Firefox enters fullscreen and mounts the gallery inside it, but after Close templates in detail, fullscreenElement is null. Later Firefox capture/insertion assertions are unreached. Native cause versus automation limitation remains unconfirmed. Minimal native probes passed; no unexpected application exitFullscreen call was observed.
**Acceptance:** Preserve the original assertion and trace actual trusted pointer, focus, root and portal lifecycle; pass the unchanged Firefox scenario through closure, capture and insertion, plus relevant cross-browser regressions. Record native/headed observations separately.
**Scope:** Only this Firefox scenario and its unreached downstream assertions are deferred. No new permission to suppress unrelated errors or broaden prior deferrals.

Plans:
- [ ] TBD (promote with $gsd-review-backlog when ready)

### Phase 999.21: Templates native acceptance and intermittent timer cleanup (BACKLOG)

**Goal:** Complete deferred physical IME, touch/software-keyboard and native 200% browser zoom observations; diagnose the intermittent timer-cleanup error.
**Requirements:** Scoped Phase 10 verification follow-up for TPL-01, TPL-02, ROAD-01 and ROAD-02.
**Plans:** 0 plans
**Disposition:** User accepted the reviewed Phase 10 scope on 2026-11-14 and explicitly deferred remaining native checks and timer-cleanup uncertainty. Preserve the original failing run and unchanged passing diagnostic; cause remains unresolved. Existing WebKit recovery and Firefox fullscreen exceptions remain 999.18 and 999.19.
**Evidence:** [10-ACCEPTANCE.md](milestones/v1-phases/10-reusable-product-and-roadmap-templates/10-ACCEPTANCE.md) (scoped acceptance) and [10-12-EXECUTION.md](milestones/v1-phases/10-reusable-product-and-roadmap-templates/10-12-EXECUTION.md) (probes and outcomes).
**Acceptance:** Record actual browser/platform/input observations; investigate request cleanup without suppressing errors or weakening assertions.
**Numbering:** 999.20 was promoted to Phase 16; its historical identifier is reserved.

Plans:
- [ ] TBD (promote with $gsd-review-backlog when ready)

### Phase 999.22 — Mockups native zoom and physical accessibility checks (BACKLOG)

The user deferred these Phase 11 observations on 2026-11-18.

- Verify actual 200% browser zoom in Firefox and WebKit on the Mockups gallery, screen and component lists, and insertion recovery controls. Record the browser zoom setting and whether every action remains reachable.
- Exercise those surfaces with physical touch, spoken screen-reader output, and operating-system accessibility scaling. Record the device, operating system, browser, and observed result.

Chromium's measured 200% browser zoom and automated narrow-layout checks have separate evidence in the [Phase 11 UI checklist](milestones/v1-phases/11-editable-mockups/11-UI-CHECK-RESULTS.md) (results by surface and browser).

### Phase 999.24: Firefox studio test browser fails to launch (BACKLOG)

Deferred by the user on 2026-12-17. Both Phase 15 production studio cases stalled before page creation in Playwright Firefox. Headless logs reported a sandbox extension failure and a software compositor framebuffer error. The headed probe exited during launch. Root cause remains open. This is separate from 999.19 fullscreen behavior.

Reproduce with a fresh isolated browser profile, verify browser startup and run `npx playwright test studio.spec.ts --project=prod-firefox`. Close when both tests pass without skips on the approved design. Preserve the [Phase 15 results](milestones/v1-phases/15-apply-astryx-design-system/15-02-SUMMARY.md) (original verification limits).

### v1 verification and follow-up register

These items carry forward under stable identifiers. Some need evidence reconciliation only. The [archived audit](milestones/v1-MILESTONE-AUDIT.md) records the original findings. Refresh verification for Phases 1–4, 6–11 and 13–15 before relying on their reports for a new release.

| ID | Area | Item | Follow-up |
| --- | --- | --- | --- |
| V1-01 | Debug | Follow Me acceptance polish | Recheck remaining native platform behavior. |
| V1-02 | UAT | Phase 3 access review | Reconcile the missing review status. The scan found zero pending scenarios. |
| V1-03 | Verification | Phase 10 templates | Retain the 70/79 technical verdict and scoped acceptance. See 999.18, 999.19 and 999.21. |
| V1-04 | Quick task | Workshop templates and mockup controls | Reconcile the missing completion status with its implementation evidence. |
| V1-05 | Quick task | Canvas interactions | Reconcile the missing completion status with its implementation evidence. |
| V1-06 | Quick task | Topic editing and new boards | Reconcile the missing completion status with its implementation evidence. |
| V1-07 | Quick task | Local board lifecycle | Reconcile the missing completion status with its implementation evidence. |
| V1-08 | Quick task | Save status and font controls | Reconcile the missing completion status with its implementation evidence. |
| V1-09 | Quick task | Swimlane insertion, containment and UML | Reconcile the missing completion status with its implementation evidence. |
| V1-10 | Planning | Visual UX review | Define mandatory visual checks for future closure. |
| V1-11 | UI | Animations and custom icons | Review motion and icon proposals. |
| V1-12 | Seed | SEED-003 | Revisit brand assets and naming. |
| V1-13 | Phase 1 | Dependency and bundle observations | Review the inherited advisory, engine range and oversized chunks. |
| V1-14 | Phase 2 | Native input and magnification | Collect remaining native evidence. Retain the resolved copy and pointer cases. |
| V1-15 | Phase 3 | Runtime compatibility | Recheck the inherited advisory and supported deployment runtime. |
