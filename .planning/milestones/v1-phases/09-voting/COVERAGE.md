# Phase 09 — Coverage and execution map

No external API integration: this phase adds first-party voting to the existing authenticated canvas, SQLite storage and collaboration transport. It introduces no external service or package installation.

## Authority and planning evidence

Sources: [09-CONTEXT.md](09-CONTEXT.md) (approved D-01–D-14), [09-RESEARCH.md](09-RESEARCH.md) (implementation constraints), [09-UI-SPEC.md](09-UI-SPEC.md) (eight approved surfaces and 50 states), [REQUIREMENTS.md](../../v1-REQUIREMENTS.md) (VOTE-01–VOTE-04), and [ROADMAP.md](../../v1-ROADMAP.md) (phase goal and ordered delivery).

D-13/D-14 explicitly settle research A2/A3. Earlier contingent wording in [09-PATTERNS.md](09-PATTERNS.md) (structural analog map) is superseded. Retain one-way ratings, with no duplicate storage-choice checkpoint. Only the final native/visual acceptance is human-gated.

Discovery is satisfied by current Phase 9 research and source-verified existing analogs; no new library/API choice is introduced. Graph context reports disabled. Agent-skills query returned no configured planner skills; project skill directories were absent. Prior Phase 7 exact receipts and Phase 8 scope/portal/backup patterns inform plans; historical passes are command/pattern evidence, never voting results. Estimate calibration: factor 1, sample_count 0, confidence low; estimates equal raw projections.

## Active plan:pre hooks

| Contribution | Observed result / application |
|---|---|
| Research, UI, pattern mapper | Existing current artifacts consumed; all locked decisions retained. |
| API coverage | Actual final-scope detector returned detected:false with zero signals. Declaration above records the first-party-only scope. |
| Assumption delta | Actual scan detected chosen: choose eligible cards. 09-01 records no-change: exact native identity remains primary; session selection is a frozen subset and allowances are per participant. |
| Schema gate | No ORM schema paths from the detector's supported patterns are in scope. Existing SQLite migrations run on application startup; actual reopen/backup/restore tests prove schema application. No ORM push command is invented. |
| Security | ASVS level 1 and high severity blocking threshold; every plan has uniquely numbered T-09 threats. T-09-SC is the shared reserved supply-chain ID. |
| TDD | Configuration false; task-level behavior-first tests used where beneficial. Tracers run through actual browser or storage paths. |

## Multi-source audit

Coverage means assigned to an executable plan, not implemented or passed.

| Source | ID | Feature/constraint | Plans | Status |
|---|---|---|---|---|
| GOAL | Phase 09 | Owner/Editor runs selected-card private voting with individual allowances, aggregate reveal and continued editable collaboration | 01–12 | COVERED |
| REQ | VOTE-01 | Select eligible cards, invite writers and explicitly join | 01, 02, 03, 06, 09, 10 | COVERED |
| REQ | VOTE-02 | Assign fixed individual 1–99 allowances, default 5 | 01, 02, 03, 09 | COVERED |
| REQ | VOTE-03 | Private bounded add/remove including concurrency, exact retry and deletion | 03, 04, 05, 06, 10 | COVERED |
| REQ | VOTE-04 | End/cancel, aggregate results and ongoing editing/discussion | 07, 08, 09, 10, 11, 12 | COVERED |
| CONTEXT | D-01 | Any writer manages; one active session | 01, 02, 07 | COVERED |
| CONTEXT | D-02 | Explicit sticky/text-shape/topic selection | 02, 10 | COVERED |
| CONTEXT | D-03 | Selected writer invitations; explicit join; Viewer observation | 02, 03, 06 | COVERED |
| CONTEXT | D-04 | Fixed cards/invitees after start | 02, 03, 07 | COVERED |
| CONTEXT | D-05 | Individual fixed allowance, default 5 | 02, 03, 09 | COVERED |
| CONTEXT | D-06 | Multiple votes on a card | 03 | COVERED |
| CONTEXT | D-07 | Own remove/refund, optional unused votes | 03, 04 | COVERED |
| CONTEXT | D-08 | Own ballot only; aggregate-only terminal visibility | 03, 06, 07, 09, 10 | COVERED |
| CONTEXT | D-09 | Writer-confirmed end/cancel | 07, 09 | COVERED |
| CONTEXT | D-10 | Ranks/tied totals/badges/locate/durable results/new session | 07, 10 | COVERED |
| CONTEXT | D-11 | Editable cards; atomic delete/refund; Undo eligibility; deleted final rows | 04, 07, 10 | COVERED |
| CONTEXT | D-12 | Durable votes; refresh; disconnected/role gates; exact unknown recovery | 01, 03, 05, 06 | COVERED |
| CONTEXT | D-13 | Canvas-only copy/export/import/fork; full backup retains voting | 01, 07, 08 | COVERED |
| CONTEXT | D-14 | Delete personal ballots on end/cancel; board-lifetime aggregates/minimal receipts; latest only | 05, 07, 08 | COVERED |
| RESEARCH | R01 | Relational authority, composite keys, positive counts, one active-session constraint | 01, 03 | COVERED |
| RESEARCH | R02 | Canonical digest, strict allowed keys, immutable exact actor/tab/epoch identity | 01, 03, 05 | COVERED |
| RESEARCH | R03 | Revalidate current access/durable admission/epoch inside synchronous transaction; rollback on thrown errors | 01, 03, 04, 06 | COVERED |
| RESEARCH | R04 | Own ballot revision plus public lifecycle revision and per-card availability generation | 01, 03, 04, 06 | COVERED |
| RESEARCH | R05 | Native classifier and rich-text labels, sticky child IDs, valid topic tree, frozen eligibility | 02, 04 | COVERED |
| RESEARCH | R06 | Document receipt replay and actual live/non-live native before/after commit/refund | 04 | COVERED |
| RESEARCH | R07 | Delete/Undo ABA, vote/delete/end/cancel/start/two-tab races | 03, 04, 07 | COVERED |
| RESEARCH | R08 | Minimal writer roster including offline admitted users; no grants permission widening | 02 | COVERED |
| RESEARCH | R09 | Recipient projection fields; no other join/spend/allowance/activity metadata | 03, 06, 07 | COVERED |
| RESEARCH | R10 | Private long-poll payload/cursor/header/timestamp and wake behavior | 06 | COVERED |
| RESEARCH | R11 | Durable immutable pending journal before send, transactional pending ownership, storage failures | 05 | COVERED |
| RESEARCH | R12 | Unknown receipt terminal fencing and no reconnect recast; fresh projection after receipt | 05 | COVERED |
| RESEARCH | R13 | Board/account/document/session/epoch lifetime; access loss and stale delivery | 05, 06 | COVERED |
| RESEARCH | R14 | Exact backup schema/table/invariant validation and legacy normalization | 01 | COVERED |
| RESEARCH | R15 | Real cold reopen, active/completed/canceled backup restore and fresh-epoch rejection | 01, 07 | COVERED |
| RESEARCH | R16 | Transfer omission and minimal-retention approved A2/A3 | 07, 08 | COVERED |
| RESEARCH | R17 | Aggregate ranks including zeros and deletion order, latest-session view | 07 | COVERED |
| RESEARCH | R18 | Component/portal/anchor responsibilities; explicit follow-aware locate | 09, 10 | COVERED |
| RESEARCH | R19 | No dependency installation; existing authenticated fixtures and native document paths | 01–12 | COVERED |
| RESEARCH | R20 | Bounds/strict integers/IDs/labels/body size without concurrent-user cap | 01, 02 | COVERED |
| RESEARCH | R21 | All 50 UI states, widths/zoom/fullscreen/reduced motion, timer/comments coexistence | 09, 10, 11, 12 | COVERED |
| RESEARCH | R22 | Impeccable audit, actual exported rendered evidence and native human acceptance | 11, 12 | COVERED |
| RESEARCH | R23 | STRIDE/ASVS current authority, data protection and stored invariants | 01–12 | COVERED |
| RESEARCH | R24 | Existing deferrals preserved; no production/provider or historical evidence substitution | 01–12 | COVERED |

No source items are missing. Deferred Phase 5/backlog work, 999.3/999.4/999.6/999.7/999.9–999.16, MCP/Plane and Astryx remain outside this phase under their existing dispositions. No new deferral is introduced.

## Dependency and ownership map

Each plan has two tasks; the first is a production tracer or a real candidate verification tracer. Tasks list at most five modified files. Each plan owns its files during its assigned wave. Same-wave plans have zero file overlap. Expensive tests additionally share one serialized execution lane.

| Plan | Wave | Needs | Creates / user-visible outcome | Checkpoint |
|---|---|---|---|---|
| 09-01 | 1 | Accepted Phase 8 and existing auth/native canvas | Durable selected-card session tracer | None |
| 09-02 | 2 | 09-01 | Complete eligible-card and participant setup | None |
| 09-03 | 3 | 09-02 | Explicit join and private personal ballots | None |
| 09-04 | 4 | 09-03 | Atomic deletion refunds and undo eligibility | None |
| 09-05 | 5 | 09-04 | Durable uncertain intent and terminal fencing | None |
| 09-06 | 6 | 09-05 | Recipient-private live delivery and access transitions | None |
| 09-07 | 7 | 09-06 | Confirmed end, cancellation and durable ranked results | None |
| 09-08 | 8 | 09-07 | Canvas-only copies, archives and recovery forks | None |
| 09-09 | 8 | 09-07 | Responsive voting controls and tool coexistence | None |
| 09-10 | 9 | 09-09 | Canvas badges, locate and complete UI-state coverage | None |
| 09-11 | 10 | 09-08, 09-10 | Current-candidate voting verification and visual audit | None |
| 09-12 | 11 | 09-11 | Prepared native review and scoped voting acceptance | Final human review |

Wave 8 plans 09-08 and 09-09 can edit independently. Their server/browser commands must run sequentially. All other shared-file dependencies are explicit. Required final-plan inputs are actual evidence; unresolved failures route to the owning implementation plan and affected revalidation.

Plan 09-01's ten-file scope is one compatibility-coupled capability: two new production modules, two registration-only edits, two bounded existing backup/restore adaptations and four test files. Its two five-file tasks remain in one executor context because the immutable backup schema must match the newly registered migration. Task 1's browser/static gate is an internal checkpoint against disposable synthetic databases. Task 2's targeted storage/server gate, server typecheck and repeated authenticated tracer establish the complete candidate. Both tasks' production changes are committed together only after that compatibility gate; ordinary service use and publication also wait. An interruption preserves an incomplete, uncommitted progress record for resuming Task 2, rather than creating a backup-incompatible completed revision. This bounded responsibility/gate arrangement, rather than the low-confidence token estimate, addresses the 09-01 scope warning without changing feature scope or waves.

## Approved UI state coverage

[09-UI-SPEC.md](09-UI-SPEC.md) (approved surface/state contract) defines 50 element/category pairs. Each pair must be observed in prod, prod-firefox and prod-webkit. Plan 10's reporter requires 150 successful state/project obligations, plus the specified responsive/focus/fullscreen/domain scenarios. A source declaration alone cannot satisfy an obligation.

| State ID | Surface | Category | Implementation plans | Verification tasks | Current evidence |
|---|---|---|---|---|---|
| E2-empty | E2 | empty | 02, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E3-empty | E3 | empty | 03, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E4-empty | E4 | empty | 03, 05, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E6-empty | E6 | empty | 07, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E7-empty | E7 | empty | 07, 10 | 10-02; 11-01 | Planned, unexecuted |
| E1-loading | E1 | loading | 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E2-loading | E2 | loading | 02, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E3-loading | E3 | loading | 03, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E4-loading | E4 | loading | 03, 05, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E5-loading | E5 | loading | 04, 10 | 10-02; 11-01 | Planned, unexecuted |
| E6-loading | E6 | loading | 07, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E7-loading | E7 | loading | 07, 10 | 10-02; 11-01 | Planned, unexecuted |
| E8-loading | E8 | loading | 05, 06, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E1-error | E1 | error | 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E2-error | E2 | error | 02, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E3-error | E3 | error | 03, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E4-error | E4 | error | 03, 05, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E5-error | E5 | error | 04, 10 | 10-02; 11-01 | Planned, unexecuted |
| E6-error | E6 | error | 07, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E7-error | E7 | error | 07, 10 | 10-02; 11-01 | Planned, unexecuted |
| E8-error | E8 | error | 05, 06, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E2-populated | E2 | populated | 02, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E3-populated | E3 | populated | 03, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E4-populated | E4 | populated | 03, 05, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E7-populated | E7 | populated | 07, 10 | 10-02; 11-01 | Planned, unexecuted |
| E2-partial | E2 | partial | 02, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E3-partial | E3 | partial | 03, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E4-partial | E4 | partial | 03, 05, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E6-partial | E6 | partial | 07, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E7-partial | E7 | partial | 07, 10 | 10-02; 11-01 | Planned, unexecuted |
| E1-overflow | E1 | overflow | 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E2-overflow | E2 | overflow | 02, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E3-overflow | E3 | overflow | 03, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E4-overflow | E4 | overflow | 03, 05, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E5-overflow | E5 | overflow | 04, 10 | 10-02; 11-01 | Planned, unexecuted |
| E6-overflow | E6 | overflow | 07, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E7-overflow | E7 | overflow | 07, 10 | 10-02; 11-01 | Planned, unexecuted |
| E8-overflow | E8 | overflow | 05, 06, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E2-zero-one-many | E2 | zero-one-many | 02, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E3-zero-one-many | E3 | zero-one-many | 03, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E4-zero-one-many | E4 | zero-one-many | 03, 05, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E7-zero-one-many | E7 | zero-one-many | 07, 10 | 10-02; 11-01 | Planned, unexecuted |
| E1-long-text | E1 | long-text | 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E2-long-text | E2 | long-text | 02, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E3-long-text | E3 | long-text | 03, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E4-long-text | E4 | long-text | 03, 05, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E5-long-text | E5 | long-text | 04, 10 | 10-02; 11-01 | Planned, unexecuted |
| E6-long-text | E6 | long-text | 07, 09, 10 | 10-02; 11-01 | Planned, unexecuted |
| E7-long-text | E7 | long-text | 07, 10 | 10-02; 11-01 | Planned, unexecuted |
| E8-long-text | E8 | long-text | 05, 06, 09, 10 | 10-02; 11-01 | Planned, unexecuted |

## Cross-surface prohibitions and affirmative checks

| Contract | Implementation | Evidence owner |
|---|---|---|
| Active DTO/DOM/headers/cursors/announcements reveal only own ballot; no other join/spend/progress/allowance or activity-derived version | 03, 06, 09, 10 | 06-01; 10-02; 11-01 |
| Terminal projections and receipts reveal aggregates only; personal ballots removed; cancellation yields no results | 05, 07 | 07-01/02; 11-01 |
| Pending numbers never appear saved; status/refresh/reconnect cannot cast a fresh action | 03, 05 | 05-01/02; 10-02 |
| Explicit join, explicit selected cards, fixed invitees/allowances and deliberate fresh session | 02, 03, 07 | 02-02; 03-01; 07-01 |
| No automatic end when cards are gone; Undo recasts deliberately; completed deletion preserves totals | 04, 07 | 04-02; 07-02 |
| Header remains compact with no live totals/completion count; no implicit focus capture, global voting shortcut, automatic sound or celebratory motion | 09, 10 | 10-02; 11-02 |
| Viewer read-only, current role/access checks and account/board/epoch isolation | 01, 06 | 06-02; 07-02; 11-01 |
| Native card editing/movement/comments, follow-aware local locate and timer/comment draft coexistence | 04, 07, 09, 10 | 07-01; 09-02; 10-01 |
| Copies/archives/forks omit voting; full backups retain it; no history browser/backup erasure claim | 01, 07, 08 | 07-02; 08-01/02 |

## Path and command provenance

Existing source references were checked with git ls-files; proposed voting source/tests appear in artifacts-created of their first owning plan. Existing untracked public guide drafts are preserved as working-tree inputs, never overwritten wholesale. Paths are repository-relative. Commands reuse package scripts and the prior successful --maxWorkers=1 / --workers=1 production-engine convention. Browser/project names come from the existing configuration.

All new tests are created before first execution in their owning task. No passing voting test, runtime duration or actual render is claimed at planning time. Phase-closure commands intentionally exceed the quick feedback target; serialize them and record measured duration. Every task command has immediate fails_when semantics.

Planning validation: all 12 plans pass frontmatter and plan-structure validation, contain two tasks, and end with the closing output tag. Every task has read_first, acceptance_criteria and paired automated/fails_when tags; each names at most five files. Same-wave ownership has zero overlaps; 33 numbered threat IDs are unique. Structural warnings concern already-approved one-way choices and intentionally uncommitted-tree whitespace checks. These are planning checks, not implementation results.
