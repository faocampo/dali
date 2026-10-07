---
phase: "02"
slug: daily-mind-maps
status: verified
threats_open: 0
asvs_level: 1
register_authored_at_plan_time: true
created: "2026-09-13"
---

# Phase 2 — Security

Audited implementation revisions: `e52dab1`, with copy-boundary remediation `a5c6f8d`. Inline orchestrator L1 review of the plan-authored register, source and named tests. The L1 short-circuit in secure-phase applies after every planned mitigation is found. No security-agent dispatch is claimed. This audit covers local canvas boundaries; authentication and multi-user authorization retain their later phase allocation.

## Trust boundaries

- User text and clipboard data enter native rich-text and hierarchy conversion.
- Canvas commands and deferred callbacks mutate the current editable document.
- Visibility and selection determine exported membership, bounds and pixels.
- Synthetic test evidence and publishable history cross the public repository boundary.

## Threat register

The register contains 25 plan-qualified rows and 25 distinct IDs across the nine implementation/correction plans. On 2026-10-07, the user authorized identifier reconciliation: plan 02-03 keyboard routing was renamed from T-02-05 to T-02-26, and hierarchy commands from T-02-06 to T-02-27. Plan 02-01 retains T-02-05 and T-02-06. Threat meanings, mitigations, severity and prior evidence are unchanged.

| Plan / ID | Category | Component | Severity | Disposition | Status | Source and test evidence |
|---|---|---|---|---|---|---|
| 02-01 / T-02-01 | Tampering / E | mindmap.ts labels | high | mitigate | CLOSED | `mindmap.ts` insertMindmap/addTopic and native rich text; `mindmap-formatting.spec.ts` inert markup and exact international labels. |
| 02-01 / T-02-03 | Tampering | compatibility/history | high | mitigate | CLOSED | `mindmap.ts` changeMindmap and `mindmap-compatibility.ts` layout/collapse snapshots; compatibility and collapse fault/Undo cases. |
| 02-01 / T-02-05 | Tampering | copy and deferred layout | high | mitigate | CLOSED | Copy: `withNativeCopySources` and final CRUD current guard; copy stale-source cases. Keyboard: `mindmap-keyboard.ts` composed-path/composition/repeat guards; keyboard exact-count cases. |
| 02-01 / T-02-06 | Denial of service | malformed native conversion | high | mitigate | CLOSED | `validateMindmapCopyData`, `validateMindmapState`, assertMutableMap preflight; malformed copy/collapse cases, unchanged serialized content. |
| 02-02 / T-02-18 | Tampering | native clipboard and board-copy routes | high | mitigate | CLOSED | Native copy converter retains ID remapping; document transformer independent scope; copy complete-child-record and independent-edit tests. |
| 02-02 / T-02-19 | Tampering / E | queued duplicate mutation | high | mitigate | CLOSED | Invocation-time source capture, withNativeCopySources and final CRUD guard; removed/detached/readonly/locked source cancellation tests. |
| 02-02 / T-02-20 | Denial of service | copied hierarchy | high | mitigate | CLOSED | validateMindmapCopyData rejects invalid identities/parents/cycles/geometry before converter writes; malformed clipboard cases. |
| 02-03 / T-02-26 | Tampering | keyboard routing | medium | mitigate | CLOSED | Copy: `withNativeCopySources` and final CRUD current guard; copy stale-source cases. Keyboard: `mindmap-keyboard.ts` composed-path/composition/repeat guards; keyboard exact-count cases. |
| 02-03 / T-02-27 | Tampering | hierarchy commands | high | mitigate | CLOSED | `validateMindmapCopyData`, `validateMindmapState`, assertMutableMap preflight; malformed copy/collapse cases, unchanged serialized content. |
| 02-03 / T-02-07 | Denial of service | derived visibility and native observers | high | mitigate | CLOSED | Iterative visited traversal with 3N budget and depth guard before native recursion; state 12000-node chain and collapse repeated-toggle cases. |
| 02-03 / T-02-08 | Tampering / E | deferred command lifecycle | high | mitigate | CLOSED | assertMutableMap plus connected/current-store/read-only/descendant-lock checks; keyboard guards and disposed callback cases. |
| 02-03 / T-02-09 | Information disclosure | hidden selection/layers | medium | mitigate | CLOSED | `selection-summary.ts` effective visibility and compatibility grid/selection guards; visibility Layers, pointer, marquee and navigation cases. |
| 02-04 / T-02-21 | Tampering | arrangement and deletion | high | mitigate | CLOSED | Arrangement guards and CRUD removeElement validate full affected hierarchy and descendant locks; subtree delete/Undo and ordinary-object cases. |
| 02-04 / T-02-22 | Information disclosure | hidden selection/Layers | medium | mitigate | CLOSED | Effective visibility shared by selection summary, Layers and native grid wrapper; all visibility selection-surface cases. |
| 02-05 / T-02-10 | Denial of service | layout scheduling | high | mitigate | CLOSED | Compatibility arranging/writable guards, finite topology preflight and depth bound; layout 7/50-topic direction, anchor and failure cases. |
| 02-05 / T-02-11 | Tampering | style and layout writes | high | mitigate | CLOSED | changeMindmap captures native Y fields/details, restores on failure; layout/formatting identity, typography and history assertions. |
| 02-05 / T-02-12 | Tampering / E | label/format controls | high | mitigate | CLOSED | formatMindmapTopic size/weight/color allowlists and native rich text; formatting empty, Unicode and inert markup cases. |
| 02-05 / T-02-13 | Spoofing | control/failure state | medium | mitigate | CLOSED | `MindMapInspector.tsx` disabled/pressed/live/error controls; accessibility focus, readonly, contrast and retry cases. |
| 02-06 / T-02-14 | Information disclosure | mindmap-export.ts / native edge adapter | high | mitigate | CLOSED | `mindmapExportSnapshot` effective visibility and selected endpoint membership before bounds/drawing; export sibling/hidden decoded pixel exclusions. |
| 02-06 / T-02-15 | Denial of service | export preflight | high | mitigate | CLOSED | Tree depth preflight and existing `export-plan.ts` side/area/intermediate raster limits; oversized visible and hidden-distant export cases. |
| 02-06 / T-02-16 | Tampering | render lifecycle | high | mitigate | CLOSED | Frozen export membership snapshots, host/document/selection revision assertion and no temporary writes; stale export and before/after native state tests. |
| 02-06 / T-02-17 | Information disclosure | public evidence | high | mitigate | CLOSED | Reviewed phase diff and commit metadata; fixtures use synthetic labels/pixels and relative repository references. Personal Git attribution is permitted by AGENTS.md. User-owned image directory remains untracked. |

## Accepted risks

None. Native OS input evidence remains a separate UAT limitation in WINDOWS.md; simulated events do not prove native clipboard/IME behavior.

## Audit trail

| Date | Register rows | Closed | Open | Method |
|---|---:|---:|---:|---|
| 2026-09-13 | 22 | 22 | 0 | Inline L1 mitigation-presence review; passing 604-case browser gate and 67 unit cases from 02-06 execution |

Post-audit adversarial review found inconsistent empty/duplicate sibling order validation and excessive depth at the clipboard boundary. Commit `a5c6f8d` unifies that preflight with the canonical validator and rejects depth above 128 before conversion. Empty order, duplicate sibling order and excessive depth failed exact-document RED assertions, then all 68 copy cases passed across four projects. T-02-06 (02-01) and T-02-20 (02-02) are CLOSED after this correction; 67 unit cases, typecheck and build also passed. No risk acceptance was invented. Final staged privacy review remains required before each commit.

## Properties correction audit — 2026-09-14

| Plan / ID | Category | Component | Severity | Disposition | Status | Source and test evidence |
|---|---|---|---|---|---|---|
| 02-07 / T-02-23 | Tampering | Properties menu lifecycle | medium | mitigate | CLOSED | ObjectContextMenu captures selected IDs, dismisses on selection/removal, and checks host connectivity before Properties. MindMapInspector checks the current topic and editing state; existing mutation guards remain. mindmap-properties.spec.ts tests changed selection, removal and detached host. |

Inline source audit and reused executor source review found the mitigation wired. This adds a local UI boundary; prior threat dispositions remain unchanged.

Plan 02-08 carries forward T-02-23: the native More adapter dispatches to the current host, the React submenu captures selection identities and dismisses on changes/removal, and Properties checks current connected host/selection before activation. Existing mutation guards remain authoritative. The native extension introduces no external service or data-storage boundary. Read-only source review found no concrete blocker; focused stale-selection/removal/detached-host tests remain in the affected suite.


## Plan 02-09 behavior correction audit — 2026-09-14

| Plan / ID | Category | Component | Severity | Disposition | Status | Source and test evidence |
|---|---|---|---|---|---|---|
| 02-09 / T-02-24 | Tampering | Branch conversion and rollback | high | mitigate | CLOSED | mindmap-node-copy.ts validates topology/depth, tracks operation-owned creations, rechecks source/destination revisions and restores only after its own attachment. mindmap-node-copy.spec.ts tests malformed payloads, locked destination, independent copies and preservation of unrelated/intervening edits after conversion failure. |
| 02-09 / T-02-25 | Tampering | Lock and unlock targets | medium | mitigate | CLOSED | ObjectContextMenu checks current connected host, captured selection identity and visibility; arrangement.ts resolves effective lock owner; the native override retains readonly/current-host guards. mindmap-lock.spec.ts covers stale retained actions and both lock/unlock routes after deselection. |

Orchestrator and reused-executor review corrected intermediate rollback and stale-selection findings. Final validation provenance is recorded in 02-09-SUMMARY.md. Authentication and multi-user authorization remain allocated to later phases.

## Security Audit 2026-10-07

| Metric | Count |
|---|---:|
| Plan-qualified registered threats | 25 |
| Distinct IDs after authorized reconciliation | 25 |
| Mitigations found / closed | 25 |
| Open | 0 |

Current-source L1 presence audit retained every approved disposition. Canonical state validation, bounded native depth, current-host/store/readonly/lock guards, composition/repeat routing, operation-owned branch rollback, effective-visibility export membership, both-endpoint edge selection, export allocation limits and captured Properties selection checks remain present in the named implementation. The independent seven-file review in 02-REVIEW.md found no new confirmed issue. Under the secure-phase L1 short-circuit, no security subagent was required. T-02-26/27 retain the keyboard/hierarchy meanings formerly duplicated by the plan-02-03 register.

Current fresh behavioral checks and exact revision scope are recorded in 02-REFRESH-2026-10-07.md. Historical broad-run counts and failed attempts retain their original scope. MIND-05 live structural admission remains assigned to Phase 5; no concurrency or actual-provider acceptance is added. Public audit artifacts use synthetic data and repository-relative references.
