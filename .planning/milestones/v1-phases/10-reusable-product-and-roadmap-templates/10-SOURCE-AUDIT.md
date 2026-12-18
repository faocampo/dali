# Phase 10 — Source Coverage and Execution Contract

Status: all 12 plans passed independent checking after two bounded revisions, with zero blockers or warnings. Implementation gates are pending. All entries below mean planned coverage only.

Inputs: [10-CONTEXT.md](10-CONTEXT.md) (accepted decisions), [10-RESEARCH.md](10-RESEARCH.md) (technical constraints), [10-UI-SPEC.md](10-UI-SPEC.md) (42 approved UI truths), [REQUIREMENTS.md](../../v1-REQUIREMENTS.md) (four acceptance requirements), [ROADMAP.md](../../v1-ROADMAP.md) (approved outcome).

Decision IDs D-01–D-13 index the existing atomic bullets without changing their text or the user's twelve accepted recommendations. D10-S1 remains the separately approved six-part storage decision dated 2026-11-11. MVP story in plans is grammatical framing of the unchanged approved goal.

## Multi-source coverage audit

| Source | ID | Feature or constraint | Plans | Status |
|---|---|---|---|---|
| GOAL | Goal | Start repeatable exercises/roadmaps and independently adapt reusable copies | 01–12 | COVERED |
| REQ | TPL-01 | Users can start from reusable customer-role, PMF/pains-and-gains, assumptions/findings, and design-sprint templates. | 06,07,11,12 | COVERED |
| REQ | TPL-02 | Users can create reusable templates from canvas content and instantiate independently editable copies. | 01,02,03,04,05,06,07,08,09,10,11,12 | COVERED |
| REQ | ROAD-01 | Users can assemble roadmaps from ordinary canvas shapes, text, icons, arrows, and colors to communicate releases, goals, features, and status. | 06,11,12 | COVERED |
| REQ | ROAD-02 | Users can start from a roadmap template and edit its ordinary canvas objects. | 01,06,07,11,12 | COVERED |
| CONTEXT | D-01 | Create a new board from a template or insert one into an existing writable board. | 01,06,07 | COVERED |
| CONTEXT | D-02 | Save selected objects as a template; offer the whole board when nothing is selected. Show a preview before saving. | 02,05 | COVERED |
| CONTEXT | D-03 | Insert into an empty visible area where possible, select the inserted objects, and allow one Undo to remove the insertion. | 01,04,06 | COVERED |
| CONTEXT | D-04 | Use one compact gallery with Built-in and My templates tabs, previews, names and search. | 06,11 | COVERED |
| CONTEXT | D-05 | Each inserted copy remains independently editable. | 01,07,10 | COVERED |
| CONTEXT | D-06 | Saved templates are private to their creator. Sharing reusable templates with others is deferred. | 03,06,09 | COVERED |
| CONTEXT | D-07 | Owners and Editors can save templates from boards they can edit. System-wide Viewers cannot create templates; retain the existing Owner exception for their previously created boards. This does not grant permission to create new boards. | 03,05,07,09 | COVERED |
| CONTEXT | D-08 | The creator can rename, replace saved content after preview, or delete a personal template. Changes affect future insertions only. | 08,10 | COVERED |
| CONTEXT | D-09 | Capture a standalone copy of content and required images. Later source-board edits or deletion do not alter the template. Template deletion does not alter instantiated boards. | 02,03,07,08,10 | COVERED |
| CONTEXT | D-10 | Provide customer-role, PMF/pains-and-gains, assumptions/findings, design-sprint and roadmap templates, using clearly labeled sections, short instructions and a few editable synthetic examples. | 06 | COVERED |
| CONTEXT | D-11 | Roadmap starts with Now / Next / Later columns and editable cards for goals, features, releases and status, all ordinary canvas objects. | 06 | COVERED |
| CONTEXT | D-12 | Preserve supported canvas objects, text formatting, connections within the captured selection and required images. Exclude comments, drafts, participant/access data, timers and voting state. Show unsupported objects or external connections in the preview before saving. | 01,02,05,10 | COVERED |
| CONTEXT | D-13 | Require connectivity to save or update personal templates. Preserve the capture preview and entered details after failure while the dialog remains open. Reconcile uncertain requests before allowing retry so one action cannot create duplicate templates or insertions. Do not automatically queue submission on reconnection. | 04,05,07,08,09 | COVERED |
| CONTEXT | D10-S1.1 | SQLite private current content and independent template/destination bytes | 03,04,07,10 | COVERED |
| CONTEXT | D10-S1.2 | Atomic current-content replacement and live deletion; existing backups retained under policy | 08,10 | COVERED |
| CONTEXT | D10-S1.3 | Account-lifetime minimal receipts after deletion; future account deletion cleans records without adding UI | 03,04,08,10 | COVERED |
| CONTEXT | D10-S1.4 | In-memory unsent drafts, minimal submitted local records, scoped clearing | 05,09 | COVERED |
| CONTEXT | D10-S1.5 | Server-issued 24-hour stages with durable expiry/nonreplay fencing | 03,04,10 | COVERED |
| CONTEXT | D10-S1.6 | Verified backups include schema/live assets/receipts/stages; existing age/retention/restore rules | 03,10 | COVERED |
| RESEARCH | R-01 | Pinned native preparation, real atomic delta/history/peer proof | 01,04 | COVERED |
| RESEARCH | R-02 | Frozen selection and whole-board closure, groups/frames/maps, rich text | 02 | COVERED |
| RESEARCH | R-03 | Internal endpoints, external omission, strict bounds/version validation | 02,03 | COVERED |
| RESEARCH | R-04 | Image edit companions, original/processed bytes and thumbnails | 02,10 | COVERED |
| RESEARCH | R-05 | Creator scope, Owner exception, global creation separation | 03,07,09 | COVERED |
| RESEARCH | R-06 | Transactional storage, revision and semantic digest binding | 03,04,08 | COVERED |
| RESEARCH | R-07 | Minimal account-lifetime receipts, exact nonapplication fence | 04,05,09 | COVERED |
| RESEARCH | R-08 | 24-hour server-issued staging expiry and anti-replay tombstone | 03,04,10 | COVERED |
| RESEARCH | R-09 | Current live payload cleanup and independent destination ownership | 08,10 | COVERED |
| RESEARCH | R-10 | Versioned schema, exact backup sets/counts, older restore compatibility | 03,10 | COVERED |
| RESEARCH | R-11 | Backup age fence, configured retention and restored epoch | 10 | COVERED |
| RESEARCH | R-12 | In-memory drafts, strict minimal local submitted records and account cleanup | 05,09 | COVERED |
| RESEARCH | R-13 | No dependency change, no operator deployment claim | 01–12 | COVERED |
| RESEARCH | R-14 | Fresh browser/restart, native history/concurrency/required-asset fidelity | 01,09,10 | COVERED |
| RESEARCH | R-15 | Actual 42-state, responsive/a11y/fullscreen coexistence and Impeccable audit | 11,12 | COVERED |

## UI truth ownership

Every UI truth is copied verbatim, with ID, into plan 11 must_haves. Its matrix has 42 individual expected rows. Implementation ownership: E1/E4=01,06,09; E2/E3=06,07; E5=02,05; E6=08; E7=04,05,09. Plan 11 proves rendered states and cross-surface input; plan 12 independently reviews actual evidence.

- UI-01: Preserve stable frames/targets and action-specific feedback; unknown capability/content never enables a dependent mutation.
- UI-02: Distinguish fetch, thumbnail, required-asset, permission, revision-conflict, definitive-failure and uncertain-receipt recovery paths.
- UI-03: Scroll dialog bodies, clamp media and menus to viewport; keep controls reachable at 320px, keyboard resize and 200% zoom.
- UI-04: Card labels use bounded display with accessible full text; detail names/messages wrap, fields retain full editable values, buttons reflow.
- UI-05: Distinct personal-empty, no-results and unavailable-built-ins copy; no-data UI waits for confirmed list completion.
- UI-06: Preserve stable frames/targets and action-specific feedback; unknown capability/content never enables a dependent mutation.
- UI-07: Distinguish fetch, thumbnail, required-asset, permission, revision-conflict, definitive-failure and uncertain-receipt recovery paths.
- UI-08: Named catalog cards, contained preview and textual summaries/findings match actual content; private actions are creator-scoped.
- UI-09: Available authorized names render with unavailable-thumbnail fallback; incomplete authority/content blocks dependent actions.
- UI-10: Scroll dialog bodies, clamp media and menus to viewport; keep controls reachable at 320px, keyboard resize and 200% zoom.
- UI-11: Zero states have specific guidance; one item retains bounded card geometry; many cards/findings scroll, with singular/plural counts and no hidden omissions.
- UI-12: Card labels use bounded display with accessible full text; detail names/messages wrap, fields retain full editable values, buttons reflow.
- UI-13: Missing preview uses textual summary; empty new-board name validates; absent structured content blocks use with E3 failure guidance.
- UI-14: Preserve stable frames/targets and action-specific feedback; unknown capability/content never enables a dependent mutation.
- UI-15: Distinguish fetch, thumbnail, required-asset, permission, revision-conflict, definitive-failure and uncertain-receipt recovery paths.
- UI-16: Named catalog cards, contained preview and textual summaries/findings match actual content; private actions are creator-scoped.
- UI-17: Missing thumbnail permits use only after full content validation; missing required images blocks; explicit omission list and acknowledgement govern mixed supported captures.
- UI-18: Scroll dialog bodies, clamp media and menus to viewport; keep controls reachable at 320px, keyboard resize and 200% zoom.
- UI-19: Zero states have specific guidance; one item retains bounded card geometry; many cards/findings scroll, with singular/plural counts and no hidden omissions.
- UI-20: Card labels use bounded display with accessible full text; detail names/messages wrap, fields retain full editable values, buttons reflow.
- UI-21: Preserve stable frames/targets and action-specific feedback; unknown capability/content never enables a dependent mutation.
- UI-22: Distinguish fetch, thumbnail, required-asset, permission, revision-conflict, definitive-failure and uncertain-receipt recovery paths.
- UI-23: Scroll dialog bodies, clamp media and menus to viewport; keep controls reachable at 320px, keyboard resize and 200% zoom.
- UI-24: Card labels use bounded display with accessible full text; detail names/messages wrap, fields retain full editable values, buttons reflow.
- UI-25: Zero selection offers Whole board; zero supported captured objects disables Save with empty/unsupported-only guidance.
- UI-26: Preserve stable frames/targets and action-specific feedback; unknown capability/content never enables a dependent mutation.
- UI-27: Distinguish fetch, thumbnail, required-asset, permission, revision-conflict, definitive-failure and uncertain-receipt recovery paths.
- UI-28: Named catalog cards, contained preview and textual summaries/findings match actual content; private actions are creator-scoped.
- UI-29: Missing thumbnail permits use only after full content validation; missing required images blocks; explicit omission list and acknowledgement govern mixed supported captures.
- UI-30: Scroll dialog bodies, clamp media and menus to viewport; keep controls reachable at 320px, keyboard resize and 200% zoom.
- UI-31: Zero states have specific guidance; one item retains bounded card geometry; many cards/findings scroll, with singular/plural counts and no hidden omissions.
- UI-32: Card labels use bounded display with accessible full text; detail names/messages wrap, fields retain full editable values, buttons reflow.
- UI-33: Blank name validates; absent authoritative template disables mutation and displays deleted/unavailable state.
- UI-34: Preserve stable frames/targets and action-specific feedback; unknown capability/content never enables a dependent mutation.
- UI-35: Distinguish fetch, thumbnail, required-asset, permission, revision-conflict, definitive-failure and uncertain-receipt recovery paths.
- UI-36: Incomplete or stale template identity/revision blocks confirmation until refreshed; invalid attempted names remain editable.
- UI-37: Scroll dialog bodies, clamp media and menus to viewport; keep controls reachable at 320px, keyboard resize and 200% zoom.
- UI-38: Card labels use bounded display with accessible full text; detail names/messages wrap, fields retain full editable values, buttons reflow.
- UI-39: Preserve stable frames/targets and action-specific feedback; unknown capability/content never enables a dependent mutation.
- UI-40: Distinguish fetch, thumbnail, required-asset, permission, revision-conflict, definitive-failure and uncertain-receipt recovery paths.
- UI-41: Scroll dialog bodies, clamp media and menus to viewport; keep controls reachable at 320px, keyboard resize and 200% zoom.
- UI-42: Card labels use bounded display with accessible full text; detail names/messages wrap, fields retain full editable values, buttons reflow.

## Dependency graph and ownership

| Plan | Needs | Creates / user capability | Wave | Tasks | Checkpoint |
|---|---|---|---|---|---|
| 10-01 | Existing authenticated native editor and research | Native atomic insertion proof | 1 | 2 | None during implementation |
| 10-02 | 10-01 | Frozen supported capture and faithful native content | 2 | 2 | None during implementation |
| 10-03 | 10-01 | Private template publication, backup domain and receipt/expiry fencing | 2 | 3 | None during implementation |
| 10-04 | 10-01, 10-03 | Atomic insertion and native recovery integration | 3 | 2 | None during implementation |
| 10-05 | 10-02, 10-04 | Capture dialog and durable client intent | 4 | 2 | None during implementation |
| 10-06 | 10-05 | Complete built-in catalog and shared gallery insertion | 5 | 2 | None during implementation |
| 10-07 | 10-06 | Template creation of independent private boards | 6 | 2 | None during implementation |
| 10-08 | 10-07 | Rename replace and delete personal templates | 7 | 2 | None during implementation |
| 10-09 | 10-08 | Authority transitions and complete uncertain-operation recovery | 8 | 2 | None during implementation |
| 10-10 | 10-09 | Standalone lifetime and restored-template acceptance | 9 | 2 | None during implementation |
| 10-11 | 10-09 | Approved UI state matrix and canvas coexistence | 9 | 2 | None during implementation |
| 10-12 | 10-10, 10-11 | Current-candidate verification and visual acceptance | 10 | 2 | None during implementation |

Plans 02/03 and 10/11 have disjoint modified-file ownership. All shared-file work is sequential. First native proof gates every dependent plan. The existing dirty files stay preserved; executors merge their narrow changes with them and never reset the working tree. Account/board/reservation/schema coupling follows explicit dependencies even where files differ.

## Discovery and gate dispositions

Existing completed research supplies Level 1 source/library verification; no library install or new external service is planned. Pattern mapping was independently performed against tracked sources. Graph context is disabled. UI pre-gate passed. Codebase drift was skipped because no structure map exists. Context-drift reported research older by timestamp after the approval annotation; the current research already records every D10-S1 bullet approved, and the parent explicitly required reuse rather than repeated research. No substantive research premise changed.

Estimate calibration: factor 1, sample_count 0, confidence low; raw estimates equal emitted token estimates. No phase split or scope reduction is requested.

## Spec-less edge probe

The actual compiled probe returned six applicable items. Preserve no-silent-drop equality: four explicit predicates below and two flagged taxonomy misses.

| Requirement | Category | Disposition | Planned evidence |
|---|---|---|---|
| TPL-01 | unclassified | FLAGGED assumption: engine did not classify catalog behavior | 06 catalog completeness and 12 independent requirement verification |
| TPL-02 | idempotency | Explicit: original intent yields at most one result; deliberate two copies remain independent | 04,09,10 |
| TPL-02 | concurrency | Explicit: partial preparation writes nothing; peer changes survive Undo; stale revisions conflict | 01,04,08,09 |
| ROAD-01 | empty | Explicit: empty/null content blocks insertion; ordinary single/many roadmap cards remain editable | 06 |
| ROAD-01 | encoding | Explicit: names use 1–120 trimmed Unicode code points; rich delta text survives native round trip | 02,05,06,08 |
| ROAD-02 | unclassified | FLAGGED assumption: engine did not classify ordinary-object instantiation | 06 ordinary controls and 12 independent requirement verification |

Prohibition recall: privacy/retention/security candidates route to the threat register and security audit; native/editability/omission/independence candidates are already explicit accepted requirements/decisions. No additional bespoke prohibition is minted. Deferred sharing, Gantt, MCP, Plane and excluded ClickUp imports remain outside Phase 10.

## Verification grounding

Use existing package scripts and production Playwright projects. Every new test path is declared in its owning task before the command executes. Per-task test creation is the local Wave 0 step; until actual execution, wave_0_complete and nyquist_compliant remain false. Immediate existing baseline: npm test -- src/canvas/account/personal-history.test.ts src/canvas/account/history-footprint.test.ts src/canvas/mindmap-state.test.ts. Native/browser commands may exceed 60 seconds including production startup; fast unit/server feedback precedes full engine gates. No grep count acceptance gates are used.

## Remaining mandatory execution gates

Native atomic insertion proof; current runtime migration/backup/restore proof; full implementation and 42-state evidence; current-candidate full unit/server/static/build/browser checks; independent verifier/security/UI review; requested Impeccable rendered audit; genuinely manual native outcomes with explicit evidence/disposition. Planning does not mark any of these passed.
