# Dali

## What This Is

Dali is an open-source collaborative canvas for product and engineering teams, extending DJAI Open Canvas. It aims to replace existing visual-planning tools for product ideation, visual planning, mind mapping, mockups, and technical solution design, using Miro Business as a capability reference for the defined product workflows. It will run on operator-managed infrastructure, authenticate internal members through Okta, and eventually connect with Plane.

## Core Value

Product and engineering teams can collaboratively turn ideas into clear product and technical plans on a shared, editable canvas that supports their daily work well enough to replace Miro.

## Current prerequisite refresh

Canonical prerequisite verification passed for Phases 01–04 on 2026-10-07. Phase 03 repairs preserve one operation and destination through unreadable responses and uncertain dialogs. Phase 04 independent review found and corrected volatile production SQLite configuration in c0da28a; production requires an absolute persistent database path. Fresh evidence includes 273 server tests, 135 client tests, 24 Chromium cases and 14 Firefox/WebKit cases, both static checks and a production build. [04-PREREQUISITE-REFRESH.md](phases/04-durable-boards-and-recovery/04-PREREQUISITE-REFRESH.md) (current bounded evidence and retained exceptions) records the scope. The independent verifier confirmed four requirements and 15 decisions within the existing acceptance. That historical refresh enabled Phase 5; the current phase is recorded in STATE.md. Independent storage/capacity 999.6, historical WebKit 999.7, actual-provider 999.4 and spoken assistive-technology 999.3 remain deferred.

## Requirements

### Validated

- ✓ CAN-01: Infinite canvas with editable frames, sticky notes, formatted text, shapes, connectors, arrows, and freehand — Phase 1.
- ✓ CAN-02: Selection, movement, resizing, grouping, alignment, duplication, layering, and styling — Phase 1.
- ✓ IMG-01: Local reference-image import and arrangement, visual crop, live adjustments, and source-size restoration — Phase 1.
- ✓ IMG-02 / IMG-03: PNG export for whole boards, frames, and selected objects, with explicit resolution and background controls — Phase 1.
- ✓ MIND-01: Hierarchical mind maps with keyboard child/sibling creation and stable inline editing — Phase 2.
- ✓ MIND-02: Nested branch collapse/expand with retained descendants and history — Phase 2.
- ✓ MIND-03: Automatic measured layout as nodes and visibility change — Phase 2.
- ✓ MIND-04: Persistent topic typography and branch styling — Phase 2.

- ✓ AUTH-01: Configurable OIDC sign-in, trusted internal admission and deliberate Dali-only sign-out — Phase 3. Actual-provider configuration/acceptance remains backlog 999.4.
- ✓ BOARD-01: Eligible members create named private boards and reopen authorized work — Phase 3.
- ✓ BOARD-02: Home identifies private/shared boards and effective Owner/Editor/Viewer roles — Phase 3.
- ✓ BOARD-03: Owners grant/revoke internal Editor/Viewer access, including clearly identified pending grants — Phase 3.
- ✓ BOARD-04: Effective roles protect board content, images and actions — Phase 3. Existing creators retain Owner privileges; system Viewers remain read-only on shared boards and cannot create new boards or imports.

Evidence: [Phase 3 verification](phases/03-okta-and-board-access/03-VERIFICATION.md) (fresh complete automated gate, user acceptance and explicit deferrals).

Evidence: [Phase 2 verification](phases/02-daily-mind-maps/02-VERIFICATION.md) (four requirements, corrective regressions and final user approval).

Evidence: [Phase 1 verification](phases/01-editable-canvas-and-image-portability/01-VERIFICATION.md) (regression results and user acceptance).

- ✓ SAVE-01 / SAVE-02: Durable reopening and acknowledged save-state behavior — Phase 4, user-validated with WebKit follow-up 999.7.
- ✓ OPS-01 / OPS-02: Deployment, backup and restoration — Phase 4, within accepted local evidence; independent storage/capacity remains 999.6.

- ✓ FOLLOW-01: Avatar-based following, explicit single-presenter fullscreen participation, independent exit/navigation and protected access lifecycle — Phase 6. Accepted prepared Chromium/macOS review and final automated follow-up; native browser/touch follow-up remains 999.13 and original early collection output remains unavailable.

Evidence: [Phase 6 verification](phases/06-follow-me/06-VERIFICATION.md) (scoped passed verdict with two explicit user-accepted exceptions).

- ✓ VOTE-01–VOTE-04: Selected-card invitations, individual allowances, private bounded ballots and shared aggregate results with continued editing — Phase 9, scoped acceptance on 2026-11-10. Native fullscreen Escape, timer/comments coexistence and unreviewed native browser/touch checks remain backlog 999.17. See [09-VERIFICATION.md](phases/09-voting/09-VERIFICATION.md) (independent scoped verification and accepted override).

- ✓ ROAD-01 and ROAD-02: Users build roadmaps from ordinary canvas objects or insert an editable roadmap template. See [Phase 10 verification](phases/10-reusable-product-and-roadmap-templates/10-VERIFICATION.md) (template checks and accepted deferrals).

- ✓ GANTT-01–GANTT-04: Users add a chart, create and edit tasks with calendar dates, navigate the timeline and move or resize labeled bars. Chart templates retain independent tasks across saves and reloads. See [Phase 13 verification](phases/13-manual-gantt-widget/13-VERIFICATION.md) (requirement evidence and browser matrix).

### Active

These are the agreed capabilities to scope into requirements and phases, rather than a commitment to deliver all capabilities in the first development phase.

#### Collaboration and facilitation

- [ ] Participants can edit a board together in real time with no product-enforced concurrent-user cap; validate with 20 simultaneous users on one canvas.
- [x] Users can attach persistent comments to specific canvas entities, using Miro's entity-anchored comments as an interaction reference.
- [x] Facilitators can run a shared timer. Phase 8 accepted on 2026-11-06; see [08-ACCEPTANCE.md](phases/08-shared-timer/08-ACCEPTANCE.md) (user approval and scoped verification).

#### Canvas and product design

- [x] Expand the icon palette for product and technical diagrams. Core primitives shipped in Phase 1 and the four technical palettes in Phase 12.
- [x] Expanded diagram palettes support product flows, UML-style sequence diagrams, swimlanes, and C4-style system diagrams. See [Phase 12 verification](phases/12-technical-diagram-palettes/12-VERIFICATION.md) (editing and portability checks).
- [x] Users create mockups on the canvas and discuss imported screenshots alongside them.
- [ ] Users create and reuse product-ideation and design-sprint templates with frames, notes, structured layouts, and images.
- [ ] Templates support customer-role maps, product-market-fit discovery, pains/gains, and assumptions/findings layouts.
- [ ] Users arrange reference diagrams, photos, and notes for presentation ideation on the canvas.

#### Mind maps

- [ ] MIND-05: Retain mind-map hierarchy and content through durable saving, reopening and concurrent editing — Phase 5.

#### Agent participation after the initial release

- [x] Phase 14 extends diagram and mind-map creation to board-scoped MCP editing. The user approved owner opt-in, individual consent, visible attribution and reviewed deletion. See [verification](phases/14-ai-agent-canvas-editing-through-an-mcp-server/14-VERIFICATION.md) (local tests and limits).


### Deferred to Later Iterations

- Actual Okta-compatible provider configuration and acceptance: postponed on 2026-09-24 until operator access is available (backlog 999.4); generic OIDC support remains implemented.
- Assistive-technology speech and interaction acceptance: moved to backlog 999.3 on 2026-09-24.

- MCP services for creating diagrams and mind maps from natural-language instructions; generated content must remain editable by the team when delivered.
- Plane integration for linking board cards/action items to tasks and sourcing task data for planning views.

### Out of Scope

- ClickUp imports — explicitly removed from scope by the user during project research.
- MCP creation in the initial release — explicitly deferred after project research.
- Plane integration in the initial iteration — explicitly deferred; the eventual target is linking board cards/action items to tasks and bringing task data into planning views.
- Editable migration of existing Miro boards in the initial iteration — users will start with new boards and exported reference images.
- Video-conferencing integrations — meetings continue in a separate conferencing application.
- Slide-presentation functionality — presentation ideation remains a canvas workflow.
- General spreadsheet-style tables — structured ideation layouts and date-driven Gantt tasks remain in scope.
- External guest access in the initial rollout — access is limited to signed-in internal members.
- General Miro feature parity — scope follows the team's diagramming and product-development workflows.

## Context

### Existing foundation

- Upstream source: DJAI Academy, [djai-open-canvas](https://github.com/DJAI-Academy/djai-open-canvas).
- The inspected upstream [README](https://github.com/DJAI-Academy/djai-open-canvas/blob/27f8bb97b10984e04e48d7650d954d0a7ecd212c/README.md) (documented features and local storage model) describes browser-local boards, shapes, connectors, frames, sticky notes, text, images, object arrangement, starter templates, board backups, and PNG/PDF exports.
- The inspected upstream [package.json](https://github.com/DJAI-Academy/djai-open-canvas/blob/27f8bb97b10984e04e48d7650d954d0a7ecd212c/package.json) (dependencies and verification commands) identifies React, TypeScript, Vite, and BlockSuite 0.22.4. This is a preliminary inspection, not an architecture or runtime validation.
- Upstream describes a client-only application. Shared persistence, identity, authorization, and real-time collaboration require design and implementation work.
- Dali's existing [LICENSE](../LICENSE) (repository license) is MIT. Upstream also declares MIT; preserve applicable attribution when incorporating source.
- The upstream source is incorporated with attribution. Phase 1 validates the local editing and image workflow; collaboration extension points remain for later phases.

### Daily workflows

1. **Product ideation:** Participants join a board while using separate video conferencing. A facilitator leads with Follow Me, works through customer needs and pains/gains templates, then runs design-sprint exercises with notes, frames, layout tables, and uploaded images. Participants vote on selected cards, review the results, and iterate on screens and product ideas. Plane task linkage is a later extension.
2. **Roadmap and product status:** A user assembles a visual roadmap with release goals, feature lists, colors, icons, arrows, and progress indicators, then complements it with a Gantt chart populated manually from tasks and dates. Task sourcing from Plane is deferred.
3. **Technical solution design:** Teams use sequence diagrams, swimlanes, system component libraries, and C4-style views to explain user interactions and technical architecture.
4. **Presentation ideation:** Users collect whiteboard photos, diagrams, reference images, and notes into a spatial workspace for developing and discussing a narrative.
5. **Mind mapping:** A daily-use workflow requires rapid keyboard-based node creation, branch expansion/collapse, and automatic layout.

### Public evidence boundary

Product requirements capture generic capabilities. Public documentation, examples, screenshots, fixtures, and test evidence use synthetic data. Operator-provided materials and deployment details remain outside the repository.

## Public Repository Boundary

Keep the repository and its entire publishable history organization-neutral. Never commit private organizational names or relationships, product information, customer data, screenshots, host paths, real identity-provider settings, deployment configuration, or operational evidence. Provide generic configuration interfaces and synthetic examples only. All real configuration and deployment settings are defined and maintained exclusively in operator-controlled infrastructure. This restriction applies to source, planning, documentation, fixtures, logs, PRs, and generated artifacts.

## Constraints

- **Deployment:** operator-managed infrastructure; hosting topology and operational requirements are still to be defined.
- **Identity:** Integrate with operator-configured OIDC SSO with Okta compatibility; protocol, application registration, and claims mapping remain to be determined.
- **Access:** Internal members only initially; enforce per-board owner/editor/viewer permissions.
- **Foundation:** Extend DJAI Open Canvas, preserving and validating useful existing capabilities.
- **Open source:** Maintain an open-source project with applicable upstream license notices.
- **Collaboration:** There is no product-enforced concurrent-user cap. Validate 20 concurrent users per canvas; this validation target is not an admission limit or evidence of unlimited infrastructure capacity. Representative board sizes and performance thresholds remain to be specified.
- **Language:** Project discussion and planning documents are in English. Product localization requirements are undecided.
- **Integration:** Plane is the future project-management target, deferred to a later iteration. ClickUp imports are excluded.
- **Schedule and budget:** No delivery deadline or infrastructure budget has been specified.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Build Dali by extending DJAI Open Canvas | Reuse an existing single-user canvas foundation | Validated in Phase 1 |
| Use the defined product workflows to scope the Miro replacement | Prioritize daily diagramming and product-development needs | Confirmed direction |
| Deploy on operator-managed infrastructure with Okta SSO | Matches the requested internal deployment and identity model | Confirmed direction |
| Provide per-board owner/editor/viewer access and a board-library home | Support private and shared work with explicit access | Validated in Phase 3 |
| Treat mind maps as an initial-scope priority | User identified them as very important for daily work | Validated in Phase 2 |
| Start with new boards and exported Miro images | User-selected initial migration approach | Confirmed direction |
| Library Import accepts an exported Dalí board archive by file picker or drag and drop, creating a new privately owned canvas | User replaced optional browser-local copying with file-based import | Implemented in quick task 260924-s1x |
| Creators retain Owner privileges on existing boards; system Viewers remain read-only on shared boards and cannot create boards/imports | Latest explicit user role decision | Accepted and verified in Phase 3 |
| Copies are available to effective Owners/Editors and create private boards owned by the copier | Explicit user ownership and capability decision | Accepted and verified in Phase 3 |
| Real-provider and spoken assistive-technology acceptance stay in backlog 999.4 and 999.3 | User-approved acceptance deferrals | Deferred; no actual-environment pass claimed |
| Defer MCP creation of editable diagrams and mind maps | User placed AI-agent creation after the initial release | Confirmed direction |
| Include roadmap composition and the Gantt widget in the initial release | User confirmed both are needed at launch | Confirmed direction |
| Store ordered tasks in a single chart with a chart-wide edit reservation | Keep concurrent edits and Undo consistent | Verified in Phase 13 |
| Store calendar days and count both endpoints, including weekends | Collaborators share the same dates across time zones and can plan one-day tasks | Verified in Phase 13 |
| Build roadmaps from ordinary shapes and templates; implement Gantt as a task/date-driven widget | User clarified the distinct editing models | Confirmed direction |
| Defer Plane integration | User explicitly chose a later iteration | Confirmed direction |
| Separate ordinary avatar-following from explicit fullscreen presentation | Users choose a target freely; presentation has one writer presenter and explicit Join | Accepted in Phase 6 |
| Retain compact avatar controls, eye/follower badges and tooltips; clear successful-exit notices | Explicit native-review refinements | Accepted with automated follow-up |
| Accept scoped Phase 6 review and defer remaining native browser/touch checks | Direct user closure decision; original collection-log limitation accepted | Complete within scope; backlog 999.13 remains |

### Execution preferences

- Execute automatically within approved plans; pause for blockers or consequential decisions.
- Deliver small phases focused on one capability at a time, with phases delivered sequentially.
- Parallel agents may perform independent work within an approved phase.
- Enable research before planning, plan checks before execution, and requirements verification after each phase.
- Use GPT-6-Astra for all agent tiers: heavy at xhigh, standard at medium, and light at low (the supported effort name for the user's requested "light").
- Keep generated pull-request descriptions to a concise change summary and validation results; omit optional PRD-style sections.

### Remaining design details

- Private-by-default new boards and explicit internal grants are accepted and verified in Phase 3.
- Research and requirements should resolve persistence/recovery, collaboration conflict behavior, shared versus personal collapse state, precise keyboard shortcuts, voting rules, comment permissions, board organization, MCP authorization and target-board selection, and supported export formats.
- Public synthetic examples will define template and editable-object acceptance criteria.

## Evolution

This document evolves at phase transitions and milestone boundaries.

After each phase transition:
1. Move invalidated requirements to Out of Scope with a reason.
2. Move verified, shipped requirements to Validated with a phase reference.
3. Add newly discovered requirements to Active.
4. Record significant decisions and their outcomes.
5. Update the product description if its behavior or scope changes.

After each milestone:
1. Review all sections.
2. Recheck the core value against team use.
3. Revisit exclusions and deferred capabilities.
4. Update context with actual usage and feedback.

---
*Last updated: 2026-10-21 after Phase 6 scoped acceptance; Phase 7 discussion begins*

Phase 6 accepted on 2026-10-21 within its recorded scope. Phase 7 Entity Comments discussion is next; Phase 5 acceptance and existing operator/native follow-ups remain deferred.

## Autonomous verification refresh — 2026-10-07

The user resumed autonomous milestone execution. Phase 1 refresh fixes final export revision checks, stable PDF physical dimensions and bounded/cancellable authorization. Fresh verification passed 50 browser cases across Chromium, Firefox and WebKit, with 14 export-dispatch and 8 selected export-plan unit cases. Existing accepted scope and deferrals remain unchanged; see [01-VERIFICATION.md](phases/01-editable-canvas-and-image-portability/01-VERIFICATION.md) (current evidence and preserved history).


## Phase 7 acceptance — 2026-11-02

COMMENT-01 is accepted after final comments refinements and explicit draft/recovery-rule confirmation. Native review scope: Chrome on macOS. WebKit composer Undo remains deferred under 999.16. See [07-VERIFICATION.md](phases/07-entity-comments/07-VERIFICATION.md) (scoped verification and exceptions). Next: Phase 8 Shared Timer.


## Phase 9 acceptance — 2026-11-10

The final reviewed voting candidate is accepted within the recorded Chrome/macOS scope. Canvas-first private voting controls remain available with the voting panel closed as explicitly approved. D-13/D-14 persistence choices remain approved. Remaining native checks are deferred to 999.17; earlier deferrals are preserved. Next: Phase 10 Reusable Product and Roadmap Templates.

*Last updated: 2026-12-15 after Phase 13 verification.*
