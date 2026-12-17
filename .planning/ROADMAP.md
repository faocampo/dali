# Roadmap: Dali

**Status:** Approved by the user.
**Milestone:** v1 initial release
**Project mode:** mvp
**Granularity:** fine
**Phase ID convention:** sequential

## Overview

### Current status for collaborators

Dali is an open-source collaborative canvas built on DJAI Open Canvas. The project is developing an editable workspace for product and engineering planning, with signed-in board access and durable storage.

### Delivered and accepted

- **Canvas editing and image export:** create and arrange common canvas objects, import reference images, and export boards, frames, or selections as PNG.
- **Mind maps:** build styled hierarchical maps, edit them from the keyboard, collapse branches, and let their layout adapt as they change.
- **Board access:** sign in through configurable OpenID Connect, create private boards, and share boards with internal Editors or Viewers.
- **Persistence and recovery:** save account boards to the application backend, reopen them across sessions, and use documented backup and restore workflows.
- **Follow Me, entity comments, and shared timer:** guide participants through a canvas, keep comments attached to canvas objects, and coordinate timed exercises.
- **Voting:** run private ballots on selected cards, set individual allowances, and reveal aggregate results when a session ends.

These capabilities correspond to Phases 1–4 and 6–9. Their acceptance includes documented scope limits and deferred operator checks; it does not declare an internal pilot or production release.

### Open: real-time collaboration

Phase 5 remains incomplete. Eight of its nine plans are complete; the remaining acceptance includes cross-browser checks, and the 20-participant load validation is deferred to backlog 999.9. Live editing, presence, personal undo and redo, reconnect and recovery flows, and access changes have implementation and test coverage, while the phase-level acceptance remains open.

### Completed: voting

Phase 9 voting was accepted on 2026-11-10 after all twelve plans and scoped verification were complete. Native follow-up remains tracked in backlog 999.17.

### Completed: reusable templates and roadmaps

Phase 10 is accepted within the user-approved scope as of 2026-11-14. Remaining native checks and timer-cleanup uncertainty are deferred to 999.21; earlier exceptions remain 999.18–999.19.

### Planned work

Phase 11 editable mockups is complete. All 273 final browser scenarios passed. Backlog 999.22 holds the deferred native zoom and physical accessibility checks. Phase 12 delivers product flows, sequence diagrams, swimlanes and C4 diagrams. See [Phase 12 verification](phases/12-technical-diagram-palettes/12-VERIFICATION.md) (editing, durability and portability results). The manual task-and-date Gantt widget is next.

All 42 v1 requirements and the phase order are approved. The plan is to deliver phases sequentially, verifying each capability before moving on.

## Phases

**Phase Numbering:** Integer phases are planned milestone work. Decimal phases are reserved for later insertions and execute between the surrounding integers.

- [x] **Phase 1: Editable Canvas and Image Portability** - Compose boards, import reference images, and export board content or selected shapes. (completed 2026-09-12)
- [x] **Phase 2: Daily Mind Maps** - Create styled hierarchical mind maps with keyboard input, branch collapse, and automatic layout. (completed 2026-09-15)
- [x] **Phase 3: Okta and Board Access** - Sign in, discover authorized boards, and manage owner/editor/viewer access. (completed 2026-09-25)
- [x] **Phase 4: Durable Boards and Recovery** - Reopen saved work across browsers and service restarts, and deploy, back up, and restore it.
- [ ] **Phase 5: Real-Time Collaborative Editing** - Coedit with presence, personal undo, safe reconnect, and active access revocation.
- [x] **Phase 6: Follow Me** - Follow a presenter's viewport and return to independent navigation. (completed 2026-10-21)
- [x] **Phase 7: Entity Comments** - Keep persistent discussion attached to specific canvas entities. (completed 2026-11-02)
- [x] **Phase 8: Shared Timer** - Run a timer that remains consistent across participants, refreshes, and late joins. (completed 2026-11-06)
- [x] **Phase 9: Voting** - Invite participants to vote on selected cards with individual allowances and reveal results. (completed 2026-11-10)
- [x] **Phase 10: Reusable Product and Roadmap Templates** - Reuse product exercises and ordinary-object roadmap compositions.
- [x] **Phase 11: Editable Mockups** - Compose editable mockup screens alongside reference images and notes. (completed 2026-11-18)
- [x] **Phase 12: Technical Diagram Palettes** - Build product flows, sequence diagrams, swimlanes, and C4-style diagrams with connected objects.
- [x] **Phase 13: Manual Gantt Widget** - Turn manually entered tasks and dates into a navigable, persistent Gantt timeline. (completed 2026-12-15)
- [x] **Phase 14: AI agent canvas editing through an MCP server** (completed 2026-12-15)
- [x] **Phase 15: Apply Astryx Design System**
- [x] **Phase 16: Import exported Dali and Miro canvases**
- [x] **Phase 17: Shape shadow controls**

## Phase Details

### Phase 1: Editable Canvas and Image Portability

**Goal**: As a canvas user, I want to compose editable content with reference images and export it, so that I can develop and share visual plans.
**Approved outcome:** Users can compose and arrange editable canvas content, incorporate reference images, and take useful image exports away from the board.
**Mode:** mvp
**Depends on**: Nothing (first phase)
**Requirements**: CAN-01, CAN-02, IMG-01, IMG-02, IMG-03
**Success Criteria** (what must be TRUE):

  1. A user can pan and zoom an infinite canvas and create editable frames, sticky notes, formatted text, shapes, arrows, connectors, and freehand drawings. (CAN-01)
  2. A user can select, move, resize, group, align, duplicate, layer, and style objects to arrange a readable board. (CAN-02)
  3. A user can import local images, including an exported Miro board and a screen capture, and arrange them alongside editable canvas content. (IMG-01)
  4. A user can export board content to an image that visibly preserves its text, shapes, connectors, and uploaded images. (IMG-02)
  5. A user can select a group of shapes and export an image containing only those selected shapes; unselected board content is excluded. (IMG-03)

**Plans**: 5/5 plans complete across 4 waves; planning verified.

**Wave 1**

- [x] 01-01-PLAN.md — Incorporate and validate the local editor and storage skeleton.

**Wave 2 (blocked on Wave 1)**

- [x] 01-02-PLAN.md — Canvas controls, primitive editing, and arrangement.
- [x] 01-04-PLAN.md — Whole-board PNG export, requested scale, and recovery.

**Wave 3 (blocked on Plan 01-02)**

- [x] 01-03-PLAN.md — Local image picker, drop, and paste.

**Wave 4 (blocked on Plans 01-03 and 01-04)**

- [x] 01-05-PLAN.md — Selected-object and frame PNG exports.

Parallel browser checks and production builds share an exclusive execution slot; file ownership stays separate.
**UI hint**: yes

### Phase 2: Daily Mind Maps

**Goal**: As a canvas user, I want to develop and reorganize mind maps through rapid keyboard editing and automatic hierarchical layout, so that I can keep my ideas readable and organized.
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: MIND-01, MIND-02, MIND-03, MIND-04
**Success Criteria** (what must be TRUE):

  1. A user can create and edit a hierarchical mind map and add child and sibling nodes using the agreed keyboard shortcuts. (MIND-01)
  2. A user can collapse a branch and later expand it with every descendant and its content preserved. (MIND-02)
  3. The visible mind-map layout adapts automatically when the user changes nodes or expands and collapses branches. (MIND-03)
  4. A user can format node text and style branches while continuing to edit the mind map as a hierarchy. (MIND-04)

**Plans**: 9/9 plans complete; all four requirements verified and Phase 2 tested and approved by the user on 2026-09-15

Plans:
**Wave 1**

- [x] 02-01-PLAN.md — Native create/reopen/export tracer and fixed typography/history compatibility.

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 02-02-PLAN.md — Native clipboard, object duplicate and independent board-copy preservation.

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 02-03-PLAN.md — Keyboard hierarchy editing and preserved nested branch collapse.

**Wave 4** *(blocked on Wave 3 completion)*

- [x] 02-04-PLAN.md — Visibility-safe selection, Layers and hierarchy-safe arrangement.

**Wave 5** *(blocked on Wave 4 completion)*

- [x] 02-05-PLAN.md — Automatic anchored layout, persistent formatting and accessible controls.

**Wave 6** *(in progress; next 04-09, then 04-14)*

- [x] 02-06-PLAN.md — Visible and selected-map PNG exports with the complete canvas regression gate.

**UAT correction**

- [x] 02-07-PLAN.md — Explicit contextual Properties and consistent right-side inspector.
- [x] 02-08-PLAN.md — Native More submenu and multi-selection alignment visibility.
- [x] 02-09-PLAN.md — Typography inheritance, branch copying and recoverable locks.

Each wave depends on the preceding plan; shared browser/build execution uses one exclusive slot. Detailed UI defaults remain research proposals under the user's planning authorization; native integration mechanisms are resolved in Phase 2 research.
**UI hint**: yes

### Phase 3: Okta and Board Access

**Goal**: As a member of the internal team, I want to sign in through Okta, find my authorized boards and work within owner-controlled permissions, so that board content and images are available only to their owners and members granted access.
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: AUTH-01, BOARD-01, BOARD-02, BOARD-03, BOARD-04
**Success Criteria** (what must be TRUE):

  1. A member can sign in through configurable OIDC SSO with Okta compatibility and sign out. Public validation uses synthetic settings; operator-specific validation and evidence remain outside the public repository. (AUTH-01)
  2. An eligible signed-in member can create a named board and reopen an authorized board from the home view. (BOARD-01)
  3. The home view distinguishes private and shared boards and displays the member's role for each accessible board. (BOARD-02)
  4. A board owner can grant an internal member editor or viewer access and revoke that grant. (BOARD-03)
  5. In separate authenticated contexts, editors can modify board content, viewers can read it but cannot change it through either the interface or direct requests, and members without access cannot retrieve the board or its images through direct document, synchronization, or image requests. (BOARD-04)

**Plans**: 12/12 complete. Approved Phase 3 scope passed the fresh gate at `63f352b`: both static checks, 110 unit tests, 116 server tests, production build, 124 standalone access cases and the complete 1,658-case browser matrix with zero failures, skips or retries. UAT records seven passes and three approved skips. Actual-provider acceptance remains backlog 999.4; spoken assistive-technology acceptance remains 999.3; optional local copying was waived and replaced with file import. [Phase 3 verification](phases/03-okta-and-board-access/03-VERIFICATION.md) (current evidence and historical limits) and [plan 12 summary](phases/03-okta-and-board-access/03-12-SUMMARY.md) (accepted outcomes) record closure. Overall progress is 3/13 phases and 26/26 currently planned plans complete; later phases remain to be planned.

Plans:
**Wave 1**

- [x] 03-01-PLAN.md — Verify dependency provenance and prepare the authenticated test harness.

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 03-02-PLAN.md — Sign in through OIDC and retain an expiring Dali session.

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 03-03-PLAN.md — Create private boards and browse the authorized library.

**Wave 4** *(blocked on Wave 3 completion)*

- [x] 03-04-PLAN.md — Save and retrieve board-bound documents and images.

**Wave 5** *(blocked on Wave 4 completion)*

- [x] 03-05-PLAN.md — Prove the production account workspace before migrating editor entry.

**Wave 6** *(blocked on Wave 5 completion)*

- [x] 03-06-PLAN.md — Open account boards in the established canvas shell.

**Wave 7** *(blocked on Wave 6 completion)*

- [x] 03-07-PLAN.md — Manage active and pending internal access.

**Wave 8** *(blocked on Wave 7 completion)*

- [x] 03-08-PLAN.md — Rename, duplicate and delete boards through role-aware controls.

**Wave 9** *(blocked on Wave 8 completion)*

- [x] 03-09-PLAN.md — Enforce native read-only editing and permitted viewer exports.
- [x] 03-10-PLAN.md — Preserve interrupted work and isolate account recovery.

**Wave 10** *(in progress)*

- [x] 03-11-PLAN.md — Copy selected browser-local work into private account boards.

**Wave 11** *(blocked on Wave 10 completion)*

- [x] 03-12-PLAN.md — Verify all access boundaries and record actual-provider acceptance.

**UI hint**: yes

### Phase 4: Durable Boards and Recovery

**Goal**: As a member or deployment operator, I want to preserve saved boards and images across browsers and service interruptions and deploy and recover the service, so that work remains available and recoverable.
**Mode:** mvp
**Depends on**: Phase 3
**Requirements**: SAVE-01, SAVE-02, OPS-01, OPS-02
**Success Criteria** (what must be TRUE):

  1. After the service restarts, an authorized member can open a saved board and all its images in another authenticated browser with no prior local board cache. (SAVE-01)
  2. A user can distinguish pending changes, acknowledged saved changes, and save failures, including when document or image storage fails. (SAVE-02)
  3. An operator can follow the documented configuration and startup procedure to deploy Dali and its required services on operator-managed infrastructure, then open an authenticated board. (OPS-01)
  4. An operator can back up and restore board documents and images, and an authorized member can reopen the restored boards with their content and images intact. (OPS-02)

**Plans**: 17/17 dispositioned; user-validated 2026-09-29 with the remaining regression fix deferred to 999.7. The full test run remains 2,051/2,052 passed.

Plans:
**Wave 1**

- [x] 04-01-PLAN.md — Prove acknowledged board and image survival through process restart

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 04-02-PLAN.md — Fence restored server state across document, image and metadata requests

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 04-03-PLAN.md — Capture reconstructable work before network synchronization
- [x] 04-10-PLAN.md — Publish verified complete SQLite backups to an independent destination

**Wave 4** *(blocked on Wave 3 completion)*

- [x] 04-04-PLAN.md — Recover authorized pending work and pause unsafe mutations
- [x] 04-11-PLAN.md — Schedule retained backups and enforce the one-hour recovery bound

**Wave 5** *(blocked on Wave 4 completion)*

- [x] 04-05-PLAN.md — Make save state follow current document and image acknowledgments
- [x] 04-12-PLAN.md — Restore an operator-selected backup into a fenced fresh target
- [x] 04-13-PLAN.md — Build and run a production-only container boundary

**Wave 6** *(local tasks complete; real cluster gate pending for 04-15)*

- [x] 04-06-PLAN.md — Download a complete authorized archive of pending recovery work
- [x] 04-09-PLAN.md — Show account-isolated pending work on authorized library cards
- [x] 04-14-PLAN.md — Deploy one durable writer with generic Kubernetes configuration

**Wave 7** *(blocked on Wave 6 completion)*

- [x] 04-07-PLAN.md — Expose actionable title-adjacent save details and image failures

**Wave 8** *(blocked on Wave 7 completion)*

- [x] 04-08-PLAN.md — Preserve title intent and warn before leaving unresolved saving

**Wave 9** *(complete within accepted local scope; independent storage/capacity deferred to 999.6)*

- [x] 04-15-PLAN.md — Measure independent storage-loss recovery, operational targets and browser recovery after backup fencing

All three tasks are complete within the accepted local scope. The local Kubernetes API drill covers 50 boards and 50 images; the corrected cold Viewer regression passes six scenarios across three production engines. The full prerequisite browser gate passes 1,960/1,960 at `5aefe81`. Independent storage/capacity remains deferred to 999.6. See [04-15-SUMMARY.md](phases/04-durable-boards-and-recovery/04-15-SUMMARY.md) (scope adjustment, evidence and retained cluster-image limits).

**Wave 10** *(accepted with regression follow-up deferred to 999.7)*

- [x] 04-16-PLAN.md — Complete cross-browser recovery and source-mapped acceptance
- [x] 04-17-PLAN.md — Close G-04-38: recovery focus, intermittent runtime errors and the complete regression

**UI hint**: yes

### Phase 5: Real-Time Collaborative Editing

**Goal**: Authorized participants can coedit a durable board with consistent content, visible presence, personal undo, and enforced access changes.
**Mode:** mvp
**Depends on**: Phase 4
**Requirements**: CAN-03, COL-01, COL-02, COL-03, COL-04, MIND-05
**Success Criteria** (what must be TRUE):

  1. Twenty authenticated participants can edit one canvas simultaneously, see changes without refreshing, and see who is present; their board content converges and acknowledged changes remain intact. The product imposes no concurrent-participant admission cap. (COL-01, COL-02)
  2. A participant can undo and redo their own canvas edits while another participant's independent edits remain intact. (CAN-03)
  3. After a temporary disconnection, participants reconnect to the same currently permitted content without losing acknowledged saved changes. (COL-03)
  4. When an owner revokes access, the affected member's active and reconnected sessions cannot continue unauthorized reads or writes, including direct synchronization and image requests and attempted queued writes. (COL-04)
  5. Participants can concurrently edit a mind map and later save and reopen it with its hierarchy and content intact. (MIND-05)

**Plans**: 8/9 plans executed; Plan 05-09 continues with high-concurrency validation deferred to 999.9
**Wave 1**
- [x] 05-01-PLAN.md — Live native editing tracer

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 05-02-PLAN.md — Complete object reservations

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 05-03-PLAN.md — Presence and participant controls

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 05-04-PLAN.md — Personal undo and redo

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 05-05-PLAN.md — Divergence-aware recovery

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 05-06-PLAN.md — Private recovery copy and latest-version flow

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 05-07-PLAN.md — Active access transitions

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 05-08-PLAN.md — Concurrent mind-map integrity

**Wave 9** *(blocked on Wave 8 completion)*
- [ ] 05-09-PLAN.md — Functional/UI acceptance; high-concurrency stability and load verification deferred by user to 999.9

**Cross-cutting constraints:**
- D-05: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- D-19: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- D-06: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- D-07: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- UI E2/loading: Show the surface-specific progress text and prevent duplicate action submissions while preserving current work.
- UI E2/error: Use the surface-specific error and retry/back action in Copywriting Contract; retain local candidates on failure.
- UI E2/overflow: Clamp floating surfaces to the viewport; roster scrolls internally; dialog content reflows with reachable actions.
- UI E2/long-text: Wrap dialog/status text; truncate compact names with full accessible tooltip; allow button height to expand.
- D-01: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- D-02: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- D-03: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- D-04: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- UI E1/empty: Use the only-self roster copy; unknown/loading presence must not imply an empty board.
- UI E1/loading: Show the surface-specific progress text and prevent duplicate action submissions while preserving current work.
- UI E1/error: Use the surface-specific error and retry/back action in Copywriting Contract; retain local candidates on failure.
- UI E1/populated: Render named roster rows with role and You/Idle markers using E1 ordering and limits.
- UI E1/partial: Use Participant for an unavailable name and role-pending indication; do not fabricate identity.
- UI E1/overflow: Clamp floating surfaces to the viewport; roster scrolls internally; dialog content reflows with reachable actions.
- UI E1/zero-one-many: Distinguish loading from only-self presence; deduplicate accounts and use avatar overflow plus full roster for many.
- UI E1/long-text: Wrap dialog/status text; truncate compact names with full accessible tooltip; allow button height to expand.
- D-08: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- D-09: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- D-10: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- UI E3/loading: Show the surface-specific progress text and prevent duplicate action submissions while preserving current work.
- UI E3/error: Use the surface-specific error and retry/back action in Copywriting Contract; retain local candidates on failure.
- UI E3/overflow: Clamp floating surfaces to the viewport; roster scrolls internally; dialog content reflows with reachable actions.
- UI E3/long-text: Wrap dialog/status text; truncate compact names with full accessible tooltip; allow button height to expand.
- D-11: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- D-14: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- D-15: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- D-16: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- D-12: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- D-13: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- UI E4/loading: Show the surface-specific progress text and prevent duplicate action submissions while preserving current work.
- UI E4/error: Use the surface-specific error and retry/back action in Copywriting Contract; retain local candidates on failure.
- UI E4/overflow: Clamp floating surfaces to the viewport; roster scrolls internally; dialog content reflows with reachable actions.
- UI E4/long-text: Wrap dialog/status text; truncate compact names with full accessible tooltip; allow button height to expand.
- UI E5/loading: Show the surface-specific progress text and prevent duplicate action submissions while preserving current work.
- UI E5/error: Use the surface-specific error and retry/back action in Copywriting Contract; retain local candidates on failure.
- UI E5/overflow: Clamp floating surfaces to the viewport; roster scrolls internally; dialog content reflows with reachable actions.
- UI E5/long-text: Wrap dialog/status text; truncate compact names with full accessible tooltip; allow button height to expand.
- D-17: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- D-18: Implement the approved decision in 05-CONTEXT.md through this slice and its behavioral tests.
- UI E6/loading: Show the surface-specific progress text and prevent duplicate action submissions while preserving current work.
- UI E6/error: Use the surface-specific error and retry/back action in Copywriting Contract; retain local candidates on failure.
- UI E6/overflow: Clamp floating surfaces to the viewport; roster scrolls internally; dialog content reflows with reachable actions.
- UI E6/long-text: Wrap dialog/status text; truncate compact names with full accessible tooltip; allow button height to expand.

**UI hint**: yes

### Phase 6: Follow Me

**Goal**: As a board participant, I want to follow another participant or join their presentation, so that I can navigate the canvas with them and return to independent navigation when I choose.
**Mode:** mvp
**Depends on**: Phase 5 implementation; user authorized progression with verification deferred to 999.12
**Requirements**: FOLLOW-01
**Success Criteria** (what must be TRUE):

  1. A participant can choose to follow a presenter and see their viewport track the presenter's navigation across the board. (FOLLOW-01)
  2. A participant can leave following and pan or zoom independently while the presenter continues navigating. (FOLLOW-01)

**Plans**: 7
**Wave 1**
- [x] 06-01-PLAN.md — Test contracts and native scenario selectors
- [x] 06-02-PLAN.md — Ordinary following and independent navigation

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 06-03-PLAN.md — Pinned sessions, cycles and connection cleanup

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 06-04-PLAN.md — Presenter arbitration and fullscreen admission

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 06-05-PLAN.md — Cancellation and authority lifecycle races

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 06-06-PLAN.md — Compact controls and UI states

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 06-07-PLAN.md — Bounded regression and native acceptance

**Scoped acceptance (2026-10-21):** The user accepted the Chromium/macOS review and final automated follow-up, accepted the historical collection-log limitation, and authorized Phase 7. Remaining native browser/touch checks are deferred to 999.13; their outcomes remain unverified.

**UI hint**: yes

### Phase 7: Entity Comments

**Goal**: As an authorized board participant, I want to discuss specific canvas entities through persistent comments, so that the discussion remains attached when content moves and the board reopens.
**Mode:** mvp
**Depends on**: Phase 6
**Requirements**: COMMENT-01
**Success Criteria** (what must be TRUE):

  1. An authorized participant can select a specific canvas entity, add a user comment attached to it, and read comments associated with that entity. (COMMENT-01)
  2. Authorized participants can move the commented entity and reopen the board while its saved comments remain readable and attached to that same entity. (COMMENT-01)

**Plans**: 10/10 plans complete; user accepted final UI and draft/recovery rules on 2026-11-02. WebKit composer Undo remains deferred under 999.16.
**Wave 1**
- [x] 07-01 — Durable selected-entity tracer

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 07-02 — SQLite upgrade, backup and restore
- [x] 07-03 — Durable drafts and exact operation reconciliation

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 07-04 — Author actions and single-thread resolution

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 07-05 — Live history and authority lifecycle

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 07-06 — Every native anchor, contextual entry and markers

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 07-07 — Responsive conversation panel and keyboard access
- [x] 07-08 — Recovery capture and deterministic identity mapping

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 07-09 — Atomic recovery imports, forks and private restoration

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 07-10 — Complete assertion matrix and human review

**UI hint**: yes

### Phase 8: Shared Timer

**Goal**: As a facilitator, I want to run a shared timer, so that every participant can time the exercise with a consistent remaining-time display.
**Mode:** mvp
**Depends on**: Phase 7
**Requirements**: TIMER-01
**Success Criteria** (what must be TRUE):

  1. A facilitator can run a shared timer and participants on the board see a consistent remaining time. (TIMER-01)
  2. A participant who refreshes or joins after the timer starts sees the remaining time for the same running timer, accounting for elapsed time. (TIMER-01)

**Plans**: 6/6 plans complete across 6 sequential waves; planning checked on 2026-11-04.

**Wave 1**
- [x] 08-01 — Durable timer tracer and persistence checkpoint

**Wave 2** *(blocked on preceding wave)*
- [x] 08-02 — Shared controls and conflicts

**Wave 3** *(blocked on preceding wave)*
- [x] 08-03 — Clock, reconnect and access lifecycle

**Wave 4** *(blocked on preceding wave)*
- [x] 08-04 — Responsive controls and presentation

**Wave 5** *(blocked on preceding wave)*
- [x] 08-05 — Completion feedback and individual sound

**Wave 6** *(blocked on preceding wave)*
- [x] 08-06 — Final automated and native acceptance

Browser/build execution is serialized; persisted-format approval precedes the first migration.
**UI hint**: yes

### Phase 9: Voting

**Goal**: As a board Owner or Editor, I want to run a voting session on selected cards with invited writers and individual allowances, so that participants can prioritize ideas privately and review shared aggregate results before continuing collaboration.
**Mode:** mvp
**Depends on**: Phase 8
**Requirements**: VOTE-01, VOTE-02, VOTE-03, VOTE-04
**Success Criteria** (what must be TRUE):

  1. A facilitator can choose eligible cards and invite participants into a voting session on those cards. (VOTE-01)
  2. A facilitator can assign each participant an individual vote allowance. (VOTE-02)
  3. A participant can vote only on eligible cards and cannot spend more than their allowance, including through concurrent attempts or retried requests. (VOTE-03)
  4. Participants can see the results after voting ends and continue editing and discussing the selected cards. (VOTE-04)

**Plans**: 12/12 plans complete
**UI hint**: yes

Plans:
- [x] 09-01-PLAN.md — Durable selected-card session tracer
- [x] 09-02-PLAN.md — Complete eligible-card and participant setup
- [x] 09-03-PLAN.md — Explicit join and private personal ballots
- [x] 09-04-PLAN.md — Atomic deletion refunds and undo eligibility
- [x] 09-05-PLAN.md — Durable uncertain intent and terminal fencing
- [x] 09-06-PLAN.md — Recipient-private live delivery and access transitions
- [x] 09-07-PLAN.md — Confirmed end, cancellation and durable ranked results
- [x] 09-08-PLAN.md — Canvas-only copies, archives and recovery forks
- [x] 09-09-PLAN.md — Responsive voting controls and tool coexistence
- [x] 09-10-PLAN.md — Canvas badges, locate and complete UI-state coverage
- [x] 09-11-PLAN.md — Current-candidate voting verification and visual audit
- [x] 09-12-PLAN.md — Prepared native review and scoped voting acceptance

### Phase 10: Reusable Product and Roadmap Templates

**Goal**: As a canvas user, I want to start repeatable product exercises and visual roadmaps from reusable canvas content, so that I can adapt each copy independently.
**Mode:** mvp
**Depends on**: Phase 9
**Requirements**: TPL-01, TPL-02, ROAD-01, ROAD-02
**Success Criteria** (what must be TRUE):

  1. A user can start from customer-role, PMF/pains-and-gains, assumptions/findings, and design-sprint templates and edit their instantiated canvas content. (TPL-01)
  2. A user can create a reusable template from canvas content, instantiate two copies, and edit either copy without changing the other or the saved template. (TPL-02)
  3. A user can assemble a roadmap from ordinary canvas shapes, text, icons, arrows, and colors to communicate releases, goals, features, and status. (ROAD-01)
  4. A user can start from a roadmap template and edit its ordinary canvas objects using the established canvas controls. (ROAD-02)

**Plans**: 11/12 plans dispositioned (Plan 10-09 scoped with backlog 999.18) across 10 waves; independent plan checker passed.
**UI hint**: yes

Plans:
**Wave 1**
- [x] 10-01-PLAN.md — Native atomic insertion proof

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 10-02-PLAN.md — Frozen supported capture and faithful native content
- [x] 10-03-PLAN.md — Private template publication and verified backup domain

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 10-04-PLAN.md — Exact mutation and insertion recovery

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 10-05-PLAN.md — Capture dialog and durable client intent

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 10-06-PLAN.md — Complete built-in catalog and shared gallery insertion

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 10-07-PLAN.md — Template creation of independent private boards

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 10-08-PLAN.md — Rename replace and delete personal templates

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 10-09-PLAN.md — Authority transitions and uncertain-operation recovery (133/138; five WebKit failures deferred to 999.18)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 10-10-PLAN.md — Standalone lifetime and restored-template acceptance
- [x] 10-11-PLAN.md — Approved UI state matrix and canvas coexistence

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 10-12-PLAN.md — Current-candidate verification and visual acceptance

### Phase 11: Editable Mockups

**Goal**: Users can explore screen ideas as editable mockups placed alongside supporting reference material on the canvas.
**Mode:** mvp
**Depends on**: Phase 10
**Requirements**: DESIGN-01
**Success Criteria** (what must be TRUE):

  1. A user can create a mockup screen on the canvas and edit its constituent content and arrangement. (DESIGN-01)
  2. A user can arrange editable mockup screens alongside imported reference images and notes to compare and discuss screen ideas. (DESIGN-01)

**Plans**: 9/9 complete. The [final verification](phases/11-editable-mockups/11-VERIFICATION.md) records both roadmap outcomes, the three-browser results and backlog 999.22.

- [x] 11-01-PLAN.md — Native editable mockup tracer
- [x] 11-02-PLAN.md — Screen movement and resize
- [x] 11-03-PLAN.md — Polished screen and component catalog
- [x] 11-04-PLAN.md — Atomic selected-screen insertion
- [x] 11-05-PLAN.md — Accessible responsive gallery
- [x] 11-06-PLAN.md — Template reuse, export and reference coexistence
- [x] 11-07-PLAN.md — Access and uncertain-operation recovery
- [x] 11-08-PLAN.md — Rendered state and browser matrix
- [x] 11-09-PLAN.md — Final verification and visual UX audit
**UI hint**: yes

### Phase 12: Technical Diagram Palettes

**Goal**: As a board editor, I want to create and move editable technical diagrams so that I can explain product interactions and technical systems while keeping their connections intact.
**Mode:** mvp
**Depends on**: Phase 11
**Requirements**: DIAG-01, DIAG-02
**Success Criteria** (what must be TRUE):

  1. A user can choose from expanded icon and shape palettes to create editable product flows and UML-style sequence diagrams. (DIAG-01)
  2. A user can use the palettes to compose editable swimlanes and C4-style system diagrams. (DIAG-01)
  3. A user can move connected diagram objects while their connector relationships remain attached to the intended objects. (DIAG-02)

**Plans**: 4/4 complete. See [Phase 12 verification](phases/12-technical-diagram-palettes/12-VERIFICATION.md) (all three roadmap outcomes and verification scope).
**UI hint**: yes

### Phase 13: Manual Gantt Widget

**Goal**: Users can visualize manually entered tasks and dates in a persistent Gantt widget and explore its calendar timeline.
**Mode:** mvp
**Depends on**: Phase 12
**Requirements**: GANTT-01, GANTT-02, GANTT-03, GANTT-04
**Success Criteria** (what must be TRUE):

  1. A user can add a Gantt widget and manually create tasks with names, start dates, and end dates. (GANTT-01)
  2. The widget shows labeled task bars against a calendar axis and updates their position and duration when the user changes task dates. (GANTT-02)
  3. A user can navigate the Gantt timeline and distinguish tasks by their bar colors. (GANTT-03)
  4. A user can start from a Gantt template, change its tasks and dates, and save and reopen the board with the widget data intact. (GANTT-04)

**Plans**: 3
**UI hint**: yes

- [x] [13-01](phases/13-manual-gantt-widget/13-01-PLAN.md) (interactive editor, storage decision and first saved chart)
- [x] [13-02](phases/13-manual-gantt-widget/13-02-PLAN.md) (reusable charts, collaboration, history and recovery)
- [x] [13-03](phases/13-manual-gantt-widget/13-03-PLAN.md) (browser matrix and requirement verification)

### Phase 14: AI agent canvas editing through an MCP server

**Goal:** Allow users to connect an AI agent to Dali through an MCP server connection so the agent can edit the canvas as a participant, with capabilities comparable to a person using the app.
**Depends on:** Phase 13
**Promoted from:** 999.14 by user decision on 2026-11-14.
**Requirements:** MCP-01, MCP-02, MCP-03, MCP-04, MCP-05
**Plans:** 3 plans
**Scope:** [Approved decisions](phases/14-ai-agent-canvas-editing-through-an-mcp-server/14-CONTEXT.md) (hosted MCP, individual delegation and reviewed deletion).

Plans:
- [x] [14-01](phases/14-ai-agent-canvas-editing-through-an-mcp-server/14-01-PLAN.md) (Hosted OAuth and read-only tracer)
- [x] [14-02](phases/14-ai-agent-canvas-editing-through-an-mcp-server/14-02-PLAN.md) (Collaborative edits and review)
- [x] [14-03](phases/14-ai-agent-canvas-editing-through-an-mcp-server/14-03-PLAN.md) (Consent, attribution and production browser checks)

### Phase 15: Apply Astryx Design System

**Goal:** Apply Astryx Design System to Dali using the package setup and user-approved theme workflow below.
**Depends on:** Phase 14
**Promoted from:** 999.15 by user decision on 2026-11-14.
**Requirements:** AST-01, AST-02
**Plans:** 2 plans

**Captured implementation instructions:**

1. Install `@astryxdesign/core`, `@stylexjs/stylex`, `@astryxdesign/theme-neutral`, and `@astryxdesign/cli` in this project, then run `npx @astryxdesign/cli init` to set up agent docs. Read the generated files to learn the conventions.
2. Ask the user what look and feel this app should have. Run `npx @astryxdesign/cli theme list`, install the closest theme package, and run `theme add <slug>`; use `--package` when owners share a slug. Import `themes` and `defaultThemeSlug` from the generated module once and pass `themes[defaultThemeSlug]` to `<Theme>`. Customize with `defineTheme({extends: importedTheme, ...})`. Use `theme eject` only when the user asks for an independent source fork. Default to neutral if the user has no preference, and show the user the result before moving on.

**Disposition:** The user selected a colorful studio style. The [studio checks](phases/15-apply-astryx-design-system/15-VALIDATION.md) (automated evidence and scope) passed. The [visual review](phases/15-apply-astryx-design-system/15-UI-REVIEW.md) (rendered library and editor) was approved on December 17. See [final summary](phases/15-apply-astryx-design-system/15-02-SUMMARY.md) (Lilac Haze and Firefox deferral).

Plans:
- [x] [15-01](phases/15-apply-astryx-design-system/15-01-PLAN.md) (Astryx setup and React compatibility)
- [x] [15-02](phases/15-apply-astryx-design-system/15-02-PLAN.md) (Studio theme, responsive controls and user review)

### Phase 16: Import exported Dali and Miro canvases

**Goal:** Provide a File → Import option for importing exported Dali canvases and Miro canvases.
**Depends on:** Phase 15
**Promoted from:** 999.20 by user decision on 2026-11-14.
**Requirements:** IMP-01, IMP-02
**Plans:** 1/1 complete

**Captured context:** Extend and consolidate the existing canvas import flow behind the File menu. Support Dali exports and investigate supported Miro export formats, preserving editable content and required images where feasible. During planning, define supported formats, conversion fidelity, unsupported-content feedback, and whether imports create a new board or insert into the current board. Miro is referenced solely as the source format for interoperability.

Plans:
- [x] [16-01](phases/16-import-exported-dali-and-miro-canvases/16-01-SUMMARY.md) (editable Dalí archives and Miro reference images). [Verification](phases/16-import-exported-dali-and-miro-canvases/16-VERIFICATION.md) (40 browser cases and supporting checks).

### Phase 17: Shape shadow controls

**Goal:** Add a **Shadow** option to the shape format menu so users can choose the shadow angle, color, blur, and transparency.
**Depends on:** Phase 16
**Promoted from:** 999.23 by user decision on 2026-12-14.
**Requirements:** SHD-01, SHD-02
**Plans:** 1 plan

Plans:
- [x] 17-01 — [Shape shadows](phases/17-shape-shadow-controls/17-01-SUMMARY.md) (preview, live editing, rendering and export)

## Public Repository Boundary

All source, planning, examples, test fixtures, and commit messages must remain organization-neutral. Tenant identifiers, real domains, membership data, screenshots, internal product information, production configuration, deployment overlays, and operational evidence belong exclusively in operator-controlled infrastructure. Generic configuration interfaces and synthetic examples may be public. This boundary applies to every phase, including deployment and identity acceptance.

## Delivery and Validation Rules

- Phases execute sequentially. Independent tasks may run in parallel within an approved phase after their contracts and ownership are clear. Every phase includes the interface, data handling, and verification needed to demonstrate its capability.
- The initial canvas and mind-map phases demonstrate editor workflows. Shared-team readiness requires the operator-configured OIDC, permission, durable recovery, and collaboration gates in Phases 3–5. Replacing Miro is evaluated against the complete approved v1 workflow set.
- Research precedes phase planning; plan checks precede execution; requirement verification follows each phase. Preserve applicable upstream attribution when incorporating DJAI Open Canvas and verify its exact extension interfaces early, including mind-map compatibility in Phase 1 preparation for Phase 2.
- Each requirement has one delivery phase. Subsequent features carry forward existing access, persistence, recovery, undo, concurrency, and image-export checks wherever their new content or state uses those capabilities. Rechecking an earlier requirement is regression coverage, not a second phase allocation.
- Direct role checks use separate authenticated contexts and crafted requests to document, synchronization, and image paths. Exercise revocation during active sessions and reconnect, and verify save acknowledgement, service restart, and backup restoration against persisted documents and images.
- Phase 5 planning must define the representative board/image sizes, edit workload, test duration, and responsiveness thresholds for 20 concurrent authenticated editors. Confirm that the product contains no participant admission cap. Twenty is the required measured workload; higher infrastructure capacity remains unmeasured until separately tested.
- Verify exported images visually, including mixed text/shapes/connectors/images and selected-shape exclusion. Open saved and restored content in a clean authenticated browser. Extend these checks to templates, diagrams, mind maps, and Gantt as they arrive.
- Public acceptance uses synthetic OIDC fixtures and a generic reference deployment. Real identity-provider configuration and production deployment validation occur in the operator-managed environment; their settings and evidence stay outside the public repository.

## Decisions to Resolve During Phase Planning

These are implementation/design details within the approved scope, rather than additional phase requirements.

- **Phase 1:** Export image format, resolution, frame behavior, and selection boundaries; pinned upstream compatibility and notices.
- **Phase 2:** Exact keyboard shortcuts, shared versus personal branch-collapse state, and collapsed-branch indicator behavior.
- **Phases 3–5:** New-board sharing defaults, Okta registration/claims, operator-managed hosting and storage, save acknowledgement semantics, backup/recovery objectives, and the representative 20-user workload with measurable acceptance thresholds.
- **Phases 6–9:** Presenter disconnect behavior, entity anchor lifecycle on deletion/copy/undo, comment and facilitation permissions, timer controls, and voting rules for repeated votes, anonymity, late joins, ties, and session closure.
- **Phases 10–12:** Bounded template/mockup/palette inventory from the generic examples and independent copying of content, connections, and image references.
- **Phase 13** uses inclusive calendar dates, continuous scrolling with Today, date fields and direct bar editing. See [accepted choices](phases/13-manual-gantt-widget/13-CONTEXT.md) (date rules and interaction model).

## Scope Boundaries

The initial release includes ordinary-object roadmap compositions and reusable roadmap templates, plus a separate Gantt widget driven by manually entered tasks and dates. MCP agent editing is promoted to Phase 14 by the 2026-11-14 user decision; Plane integration remains deferred. ClickUp imports are excluded. The approved requirements remain the authority for all other exclusions and interpretation.

## Progress

**Execution Order:** 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11 → 12 → 13 → 14 → 15 → 16 → 17

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Editable Canvas and Image Portability | 5/5 | Complete    | 2026-09-12 |
| 2. Daily Mind Maps | 9/9 | Complete    | 2026-09-15 |
| 3. Okta and Board Access | 12/12 | Complete    | 2026-09-25 |
| 4. Durable Boards and Recovery | 17/17 | Complete    | 2026-09-29 |
| 5. Real-Time Collaborative Editing | 8/9 | Open; validation deferred | - |
| 6. Follow Me | 7/7 | Complete    | 2026-10-21 |
| 7. Entity Comments | 10/10 | Complete    | 2026-11-02 |
| 8. Shared Timer | 6/6 | Complete    | 2026-11-06 |
| 9. Voting | 12/12 | Complete    | 2026-11-10 |
| 10. Reusable Product and Roadmap Templates | 12/12 | Accepted with explicit deferrals | 2026-11-14 |
| 11. Editable Mockups | 9/9 | Complete    | 2026-11-18 |
| 12. Technical Diagram Palettes | 4/4 | Complete | 2026-11-28 |
| 13. Manual Gantt Widget | 3/3 | Complete | 2026-12-15 |
| 14. AI agent canvas editing through an MCP server | 3/3 | Complete | 2026-12-15 |
| 15. Apply Astryx Design System | 2/2 | Complete | 2026-12-17 |
| 16. Import exported Dali and Miro canvases | 1/1 | Complete | 2026-12-17 |
| 17. Shape shadow controls | 1/1 | Complete | 2026-12-17 |

## Coverage and Sources

**Coverage:** 42 of 42 approved v1 requirements assigned exactly once; 0 unmapped; 0 duplicated. 36 requirements are complete across Phases 1–4 and 6–13 within their recorded scope and deferrals. The six pending requirements belong to Phase 5. Phase allocation is approved.

- [PROJECT.md](PROJECT.md) (core value, user workflows, constraints, and execution preferences).
- [REQUIREMENTS.md](REQUIREMENTS.md) (42 approved v1 requirements, validation expectations, exclusions, and phase traceability).
- [config.json](config.json) (fine granularity and enabled research, plan-check, and verification settings).
- [research/SUMMARY.md](research/SUMMARY.md) (research findings and risks, including the final scope update that supersedes the earlier phase proposal).

*Last updated: 2026-11-11 — Eight phases are accepted within their recorded scope. Phase 9 is complete; native follow-up remains 999.17. Phase 5 remains verification-deferred. Phase 10 has 11/12 plans dispositioned with recovery exceptions in 999.18; Plan 10-10 is current. See [Project State](STATE.md) (current position and acceptance evidence).*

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
**Evidence:** [04-17 diagnosis](phases/04-durable-boards-and-recovery/04-17-DIAGNOSIS.md) (observed failures and tested corrections).

Plans:

- [ ] TBD (promote with $gsd-review-backlog when ready)

### Phase 999.9: High-concurrency collaboration stability and cross-browser load validation (BACKLOG)

**Goal:** Diagnose and resolve intermittent connection expiry/server delays under the 20-account native-browser workload, and complete Firefox/WebKit load verification on a suitably provisioned runner.
**Requirements:** Deferred load-validation portion of COL-01, COL-02, COL-03 and MIND-05; preserve authorization and recovery guarantees.
**Plans:** 0 plans
**Disposition:** User explicitly parked the remaining issue on 2026-10-16 and authorized moving on. Local resource contention is the user's suspected explanation; causation remains unconfirmed. This load gate no longer blocks remaining Phase 5 functional/UI work.
**Evidence:** [05-09 execution record](phases/05-real-time-collaborative-editing/05-09-EXECUTION.md) (historical Chromium success, failed repeats and browser limitations). Latest Chromium load failed after a 43.06-second server timer delay and connection expiry; compact UI passed. Firefox native editor focus remains unresolved and WebKit heavy load was interrupted. Earlier complete Chromium success includes 21 participants and cold restart. Fixes `6d4f853` and `53a5fb7` remain in place; server 443/443, client 310/310 and both typechecks passed.
**Resume trigger:** Explicit stabilization work on an isolated or adequately provisioned runner with correlated server, storage, browser and inter-poll timing.
**Acceptance:** Reproduce and distinguish host contention from application defects, resolve any remaining defects, and pass native 20-account editing plus account 21, convergence, acknowledged content/image persistence and cold reopen in all three engines. Retain strict error checks and failed evidence. Do not silently lengthen connection expiry or replay denied edits.
**Scope:** The separate 28-state UI coverage, ordinary functional regression and human Phase 5 acceptance remain active; this deferral does not mark those checks passed.

Plans:
- [ ] TBD (promote with $gsd-review-backlog when ready)

### Phase 999.10: Participant roster viewport overflow (BACKLOG)

**Goal:** Keep the participant roster inside the viewport after resizing, including the 1280-to-640px transition.
**Requirements:** Phase 5 E1 overflow UI contract.
**Plans:** 0 plans
**Disposition:** User explicitly parked this issue on 2026-10-16 and requested GSD Next. Defer diagnosis and repair; preserve the failing assertion and observed results. This issue no longer blocks continuing remaining verification.
**Evidence:** Final ordinary regression at `05f6eba` reported 220 passes, one failure and 2,470 not run. `tests/collaboration-presence.spec.ts:128` measured roster right edge 1074.5625px at a 640px viewport. Earlier 390px checks passed. Persistent overflow versus positioning/render timing remains unconfirmed. See [05-09-EXECUTION.md](phases/05-real-time-collaborative-editing/05-09-EXECUTION.md) (test evidence and repair history).
**Acceptance:** Capture viewport, trigger and roster bounds across the resize; establish the cause; fix positioning or synchronization as warranted; verify reachable roster content and controls across Chromium, Firefox and WebKit at narrow widths and after resizing.
**Scope:** Only the known viewport failure is deferred. The unrun ordinary regression and explicit human Phase 5 acceptance remain pending.

Plans:
- [ ] TBD (promote with $gsd-review-backlog when ready)

### Phase 999.11: Writable text-shape measurement update verification (BACKLOG)

**Goal:** Determine why deferred writable shape measurement records CRUD writes without an observed document-update event; correct the product or test according to evidence.
**Requirements:** Native text lifecycle and Phase 5 integration regression.
**Plans:** 0 plans
**Disposition:** User requested parking the pending issue and advancing to Phase 6. Preserve the failure; no repair or successful verification is claimed.
**Evidence:** `tests/shape-text-lifecycle.spec.ts:83`, development Chromium: callbacks and CRUD writes observed, Yjs update count zero (expected greater than zero). Read-only and detached controls passed. Product versus assertion/timing cause remains unproven. See [05-09-EXECUTION.md](phases/05-real-time-collaborative-editing/05-09-EXECUTION.md) (retained attempts and evidence).
**Acceptance:** Correlate queued measurement, model mutation and transaction notifications; verify writable synchronization and readonly/detached isolation across engines. Preserve original failure evidence.

Plans:
- [ ] TBD (promote with $gsd-review-backlog when ready)

### Phase 999.12: Finish deferred Phase 5 acceptance (BACKLOG)

**Goal:** Complete the unfinished ordinary regression and Phase 5 human acceptance after the approved advance to Phase 6.
**Requirements:** CAN-03, COL-01, COL-02, COL-03, COL-04, MIND-05 verification follow-up.
**Plans:** 0 plans
**Disposition:** User explicitly requested moving to the next phase with the current failure parked. Phase 5 remains verification-deferred, without a full pass or human acceptance claim.
**Evidence:** 623 distinct ordinary cases passed; one observed unresolved failure is tracked in 999.11; 2,063 selected cases were not run. High-concurrency and viewport follow-ups remain 999.9 and 999.10. Earlier unit/static and focused-browser passes retain their revision scopes.
**Acceptance:** Reconcile exact test identities and current source, execute the remaining applicable cases, refresh changed coverage, resolve or explicitly disposition failures, and obtain human phase acceptance. Resume with `$gsd-execute-phase 5`; do not fabricate a completed 05-09 summary.

Plans:
- [ ] TBD (promote with $gsd-review-backlog when ready)

### Phase 999.13: Follow Me native browser and touch validation (BACKLOG)

**Goal:** Complete remaining native-platform observations for Follow Me and presentation on the then-current candidate.
**Requirements:** Deferred native-browser/device sampling for FOLLOW-01.
**Plans:** 0 plans
**Disposition:** On 2026-10-21 the user accepted Phase 6's scoped prepared-Chromium/macOS human review and final automated follow-up, deferred remaining native browser/touch checks, and authorized Phase 7. Original historical collection-log unavailability is an accepted evidence limitation, not a claim of recovered proof.
**Evidence:** [06-ACCEPTANCE.md](phases/06-follow-me/06-ACCEPTANCE.md) (direct human outcomes, final candidate, composed automated runs and original failures). Native Chromium/macOS trackpad, 200% page zoom, fullscreen controls and participation judgments passed before the final amendments; the user accepted the automated amendment checks. Native Firefox/Safari and remaining physical-touch observations remain unreported. Two synthetic CDP touch cases per non-Chromium engine remain excluded.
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
**Evidence:** [07-10 execution record](phases/07-entity-comments/07-10-EXECUTION.md) (failed experiments and current 7/9 focused revalidation). Preserve the original assertions and failed results.
**Acceptance:** Establish the cause with application/plain-textarea comparisons, verify native editing and Undo/Redo without modifying canvas content or sending drafts, then pass the original cases in both layouts and relevant cross-browser regressions.
**Scope:** Only these two known Undo failures are deferred. Remaining Phase 7 automated acceptance, visual review and mandatory human judgments remain required. A deferred result does not count as a pass.

Plans:
- [ ] TBD (promote with $gsd-review-backlog when ready)

### Phase 999.17: Voting native browser and coexistence acceptance (BACKLOG)

**Goal:** Complete the native voting checks excluded from the accepted Phase 9 review.
**Requirements:** Deferred native-platform sampling for VOTE-01–VOTE-04.
**Plans:** 0 plans
**Disposition:** On 2026-11-10 the user explicitly accepted the reviewed Chrome/macOS scope and deferred remaining native checks while authorizing continuation. Native fullscreen Escape, timer/comments coexistence and unreviewed native browser/touch checks remain unverified. Earlier successful native outcomes and automated results retain their recorded revision scope.
**Evidence:** [09-ACCEPTANCE.md](phases/09-voting/09-ACCEPTANCE.md) (exact response, accepted candidate and deferred scope).
**Acceptance:** On the then-current candidate, record browser/OS/input device and verify native fullscreen Escape, reachable timer/comment/voting controls, physical interaction and applicable remaining native-browser/touch cases. Preserve original failures and distinguish automation from actual native observations.

Plans:
- [ ] TBD (promote with $gsd-review-backlog when ready)


### Phase 999.18: WebKit template recovery refresh failures (BACKLOG)

**Goal:** Resolve five strict-browser failures remaining after the complete Plan 10-09 retry.
**Requirements:** Deferred recovery verification portion of TPL-02; whole Phase 10 acceptance remains open.
**Plans:** 0 plans
**Disposition:** On 2026-11-12 the user authorized one complete repair/reverification cycle, documentation of all probes and fixes, and deferral of residual bugs followed by the next stage. The final candidate `589838c` passed 133/138 (Chromium 46/46, Firefox 46/46, WebKit 41/46), zero skipped.
**Cases:** Create-before-commit refresh, create-after-commit refresh, replace-before-commit refresh, replace-after-commit refresh, and delete-after-commit refresh. The first four report operation-status access-control console errors; deletion reports a blob-resource error and voting-participants access-control error. Root causes remain unresolved.
**Evidence:** [10-09-EXECUTION.md](phases/10-reusable-product-and-roadmap-templates/10-09-EXECUTION.md) (complete probes, exact test identities, attempted fixes and retained failures). Unchanged focused probe 19/24, modified probe 20/24, full retry 133/138. Status-response completion barrier and preview detach-before-revoke did not eliminate the failures.
**Acceptance:** Preserve all original identity/account/digest, exactly-once and strict-console assertions; trace actual request/abort/document and blob ownership, pass the five unchanged scenarios and complete three-engine 138-case regression with zero unexpected errors. No blanket console suppression.
**Scope:** These five cases alone are deferred. Successful reruns of the prior Chromium seed timeout and Firefox tab race do not prove their historical causes. Actual backup/restore validation proceeds in Plan 10-10.

Plans:
- [ ] TBD (promote with $gsd-review-backlog when ready)


### Phase 999.19: Firefox exits fullscreen when template detail closes (BACKLOG)

**Goal:** Preserve native fullscreen through template detail closure and verify subsequent capture/insertion in Firefox.
**Requirements:** Deferred fullscreen portion of Plan 10-11 interaction acceptance; final Phase 10 verification remains required.
**Plans:** 0 plans
**Disposition:** On 2026-11-13 the user explicitly requested adding this issue to the backlog and continuing final Phase 10 verification.
**Evidence:** [10-11-EXECUTION.md](phases/10-reusable-product-and-roadmap-templates/10-11-EXECUTION.md) (complete probes and exact residual). Final full interaction gate 17/18: Chromium 6/6, Firefox 5/6, WebKit 6/6. Firefox enters fullscreen and mounts the gallery inside it, but after Close templates in detail, fullscreenElement is null. Later Firefox capture/insertion assertions are unreached. Native cause versus automation limitation remains unconfirmed. Minimal native probes passed; no unexpected application exitFullscreen call was observed.
**Acceptance:** Preserve the original assertion and trace actual trusted pointer, focus, root and portal lifecycle; pass the unchanged Firefox scenario through closure, capture and insertion, plus relevant cross-browser regressions. Record native/headed observations separately.
**Scope:** Only this Firefox scenario and its unreached downstream assertions are deferred. No new permission to suppress unrelated errors or broaden prior deferrals.

Plans:
- [ ] TBD (promote with $gsd-review-backlog when ready)

### Phase 999.21: Templates native acceptance and intermittent timer cleanup (BACKLOG)

**Goal:** Complete deferred physical IME, touch/software-keyboard and native 200% browser zoom observations; diagnose the intermittent timer-cleanup error.
**Requirements:** Scoped Phase 10 verification follow-up for TPL-01, TPL-02, ROAD-01 and ROAD-02.
**Plans:** 0 plans
**Disposition:** User accepted the reviewed Phase 10 scope on 2026-11-14 and explicitly deferred remaining native checks and timer-cleanup uncertainty. Preserve the original failing run and unchanged passing diagnostic; cause remains unresolved. Existing WebKit recovery and Firefox fullscreen exceptions remain 999.18 and 999.19.
**Evidence:** [10-ACCEPTANCE.md](phases/10-reusable-product-and-roadmap-templates/10-ACCEPTANCE.md) (scoped acceptance) and [10-12-EXECUTION.md](phases/10-reusable-product-and-roadmap-templates/10-12-EXECUTION.md) (probes and outcomes).
**Acceptance:** Record actual browser/platform/input observations; investigate request cleanup without suppressing errors or weakening assertions.
**Numbering:** 999.20 was promoted to Phase 16; its historical identifier is reserved.

Plans:
- [ ] TBD (promote with $gsd-review-backlog when ready)

### Phase 999.22 — Mockups native zoom and physical accessibility checks (BACKLOG)

The user deferred these Phase 11 observations on 2026-11-18.

- Verify actual 200% browser zoom in Firefox and WebKit on the Mockups gallery, screen and component lists, and insertion recovery controls. Record the browser zoom setting and whether every action remains reachable.
- Exercise those surfaces with physical touch, spoken screen-reader output, and operating-system accessibility scaling. Record the device, operating system, browser, and observed result.

Chromium's measured 200% browser zoom and automated narrow-layout checks have separate evidence in the [Phase 11 UI checklist](phases/11-editable-mockups/11-UI-CHECK-RESULTS.md) (results by surface and browser).

### Phase 999.24: Firefox studio test browser fails to launch (BACKLOG)

Deferred by the user on 2026-12-17. Both Phase 15 production studio cases stalled before page creation in Playwright Firefox. Headless logs reported a sandbox extension failure and a software compositor framebuffer error. The headed probe exited during launch. Root cause remains open. This is separate from 999.19 fullscreen behavior.

Reproduce with a fresh isolated browser profile, verify browser startup and run `npx playwright test studio.spec.ts --project=prod-firefox`. Close when both tests pass without skips on the approved design. Preserve the [Phase 15 results](phases/15-apply-astryx-design-system/15-02-SUMMARY.md) (original verification limits).
