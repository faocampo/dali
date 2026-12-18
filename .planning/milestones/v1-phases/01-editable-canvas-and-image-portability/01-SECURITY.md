---
phase: 01-editable-canvas-and-image-portability
status: secured
verdict: SECURED
audited_revision: ef2879c5dcc84eb60729894ccdb0190771e75f8f
audited: 2026-10-07
register_authored_at_plan_time: true
verification_depth: ASVS-L1-existing-register
asvs_level: 1
block_on: high
threats_total: 17
threats_closed: 17
threats_open: 0
---

## Security Audit 2026-10-07

**Current disposition:** SECURED for the existing Phase 1 plan-authored register, ASVS level 1, blocking threshold high. All 17 mitigation entries were checked against current source and the relevant fresh evidence at `ef2879c`. The secure-phase workflow's `threats_open: 0`, plan-authored-register, ASVS-1 short circuit applies; no additional auditor or risk acceptance is required.

| Threat | Current mitigation evidence | Disposition |
|---|---|---|
| T-01-SC | Pinned BlockSuite 0.22.4 and existing dependency provenance retained; current lockfile has integrity for all 28 direct packages, registry-only resolutions and no URL credentials. The refresh adds no dependency/install action. | CLOSED |
| T-01-PRIV | AGENTS privacy boundary, retained notices and approved history remediation; changed export source/tests use generic messages and synthetic shapes. No publication action occurred. | CLOSED |
| T-01-LIFE | Canvas mount AbortController, canceled-handle destruction and scoped runtime; fresh sticky reload, repeated reopen and rapid switching pass. | CLOSED |
| T-02-INPUT | `arrangement.ts` checks connected/writable host, rich-text focus, composition, locks, selected IDs and finite geometry before guarded native mutations; six fresh arrangement cases pass. | CLOSED |
| T-02-TEXT | Registered native paragraph/inline extensions retain HTML AST-to-delta conversion rather than raw markup insertion; existing inert-script/event-attribute regression remains active. Fresh exact Unicode/bold reload passes. Inert-HTML case was source-inspected and retains prior runtime evidence; it was not rerun in this bounded refresh. | CLOSED |
| T-02-PRIV | Drawing/arrangement fixtures use synthetic text and shapes; generated browser output remains ignored. | CLOSED |
| T-03-SIZE | `image-input.ts` validates byte count, PNG/JPEG headers and decoded dimensions; 16 MiB, 16 million pixels, 8192-side limits, 15-second decode deadline and URL cleanup. Replacement reuses validation. Fresh size/input-failure retry passes. | CLOSED |
| T-03-ACTIVE | MIME/header/raster decoder validation and plain-text SVG interception before native insertion; active-content drop rejection and raster retry pass. | CLOSED |
| T-03-RACE | Account/board/generation/store/host guards surround decode/storage and final `addBlocks`; replacement rechecks target/source immediately before mutation. Fresh stale-storage/input recovery passes. | CLOSED |
| T-03-PRIV | Synthetic image bytes and generic numbered input errors omit file paths/content; new export tests use synthetic red geometry only. | CLOSED |
| T-04-MEM | `computeExportPlan` validates finite/safe dimensions, bounded padding, side/pixel ceilings and intermediate rasters before allocation; renderer releases layers/canvas. Fresh unsafe-geometry units and bounded two-layer probe pass. | CLOSED |
| T-04-ASSET | Bounded fonts/blob decode, missing-asset rejection, origin-clean read, encoder failure handling and cleanup; actual mixed landmarks plus encoder-null/missing-blob retry pass. | CLOSED |
| T-04-STALE | Captured host/document/selection assertion returns with raster and executes after encoding and final authorization. Real held-encoding and held-authorization races reject stale pixels and refresh preview/retry in all three engines. | CLOSED |
| T-04-PRIV | New downloads are generated from synthetic fixtures; reports use repository-relative paths, preserve history disposition and authorize no publication. | CLOSED |
| T-05-SCOPE | Recursive selected identity, native ordering, included-ID filtering and authoritative frame clip; fresh group/connector exclusion and four-edge pixel checks pass. | CLOSED |
| T-05-GEOM | Safe finite geometry and integer padding 0–256; invalid frame and oversized intermediate preflight before allocation; fresh limits/intersection checks pass. | CLOSED |
| T-05-RACE | Same frozen plan and full document/selection revision guard through final synchronous dispatch; preview/download parity and real stale retry pass. | CLOSED |

WR-01 additionally bounds authorization headers/body by ten seconds and carries dialog cancellation through final dispatch. Real close and parent unmount tests release delayed responses and observe zero late downloads, then successful fresh retry in Chromium, Firefox and WebKit. CR-05's serialized PDF geometry checks also pass at DPR 1/2. See [01-VERIFICATION.md](01-VERIFICATION.md) (50 passing bounded browser cases, eight named units and evidence limits) and [01-REVIEW-FIX.md](01-REVIEW-FIX.md) (independent closure of the three refresh findings).

| Metric | Count |
|---|---|
| Existing plan-authored threats | 17 |
| Mitigations verified / closed | 17 |
| Open threats | 0 |
| Newly accepted risks | 0 |

The resolved personal-authorship concern remains resolved under the user's clarified organization-neutral privacy boundary. Earlier historical publication-blocker wording below records the prior state; it does not reopen that disposition. This L1 existing-register check makes no new live-registry/advisory, full-history privacy sweep, actual-provider or production security claim. Native OS evidence limits and later-phase deferrals remain unchanged. No source changes, additional runtime tests, risk waivers, commits or publication occurred during hook reconciliation.

> Current disposition (2026-09-11): The approved 15-commit metadata rewrite is complete and verified. The user clarified that personal Git authorship is permitted. The authorship-based publication concern below is resolved; historical audit wording is retained for traceability. Private organizational information remains prohibited. See [01-HISTORY-REMEDIATION.md](01-HISTORY-REMEDIATION.md). Image import and copy/paste feature acceptance is recorded in 01-UAT.md.


# Phase 1 Security Audit

## Closure refresh — 2026-09-12

The plan-authored 17-threat register remains closed at ASVS level 1. Source inspection and current regression coverage retain input size/decode limits, stale-operation guards, source preservation, export allocation limits, and selected-object isolation. All 256 browser cases passed. The original independent audit follows as historical evidence; its authorship blocker was resolved by the approved remediation and clarified privacy boundary.

## Historical independent audit

Independent source and regression-assertion review closed 15 of 17 registered threats. Two high-severity entries share one remaining publication-history cause. Runtime fixes were independently rechecked; reported browser results were not rerun by the security auditor.

## Publication blocker

| Threat | Severity | Evidence | Required action |
|---|---|---|---|
| T-01-PRIV | high | Fifteen implementation commits after planning retain personal author/committer metadata. | Obtain reviewed approval and anonymize affected local metadata before publication. |
| T-04-PRIV | high | Six export task/evidence commits are part of the same affected set. | Same remediation; this is one underlying history issue, not a second data leak. |

User approval for metadata-only remediation was requested and remains pending. No history rewrite or push was performed. Proposed identity is the synthetic `Dali Contributors <contributors@example.org>`. File contents and messages remain unchanged; descendants receive new hashes. Remote history is outside the proposed change. Publication stays blocked.

## Closed threats

| Threat | Verified mitigation |
|---|---|
| T-01-SC | All 19 direct exact npm integrity values independently matched the lockfile; 541 lockfile entries have integrity and credential-free registry resolutions. |
| T-01-LIFE | Mount cancellation/disposal and local reload/switching tests. |
| T-02-INPUT | Host, editability, focus, composition, lock and finite-geometry guards. |
| T-02-TEXT | Native HTML AST/text-delta processing and inert script/event-attribute tests. |
| T-02-PRIV | Synthetic canvas fixtures and excluded generated browser output. |
| T-03-SIZE | Shared byte/header/decoded-pixel limits and decode deadline; plain-text SVG rejected before native fallback; replacement validates before storage. |
| T-03-ACTIVE | PNG/JPEG byte-signature and decoder validation; no established script-execution finding. |
| T-03-PRIV | Synthetic image fixtures; generic errors omit filenames, paths and contents. |
| T-03-RACE | Host/store/board/image/source guards after validation and storage, immediately before replacement mutation; board-change/unmount regressions. |
| T-04-MEM | Finite/safe side/pixel bounds and intermediate-layer preflight before allocation; canvas cleanup. |
| T-04-ASSET | Bounded asset/font/decode/render preparation, origin-clean and encoder-null/error handling. |
| T-04-STALE | Document/board/selection revision checks before and after rendering; preview-plan dispatch. |
| T-05-SCOPE | Recursive selection identity, native layer order, frame intersection and clipped pixel tests. |
| T-05-GEOM | Bounded integer padding, valid frame rectangle and oversized-intermediate regression. |
| T-05-RACE | Frozen export plan and freshness checks. |

## Recheck evidence

T-03-SIZE: `src/canvas/image-input.ts` capture and validation; `src/canvas/image-visual-edits.ts` shared replacement validation; `tests/image-import.spec.ts` SVG rejection/raster retry; `tests/image-visual-edits.spec.ts` replacement preflight.

T-03-RACE: replacement identity checks in `src/canvas/image-visual-edits.ts`; host supplied by `SelectionInspector.tsx`; delayed storage, board-change, retry and actual unmount assertions in `tests/image-visual-edits.spec.ts`.

See [01-REVIEW-FIX.md](01-REVIEW-FIX.md) (five atomic fixes and passed validation) and [01-VERIFICATION.md](01-VERIFICATION.md) (independent product checks).

## Dependency observation

Nested Vitest/mocker 3.2.7 remains inherited; the direct runner is 4.1.11. The inspected configuration registers no mocker/interceptor development-server plugin, so the audit found no demonstrated exposure to the redirect-mock advisory in this configuration. Retain the observation for future configuration changes. Source: GitHub Advisory Database ([GHSA-82fw-gwwq-j7x9](https://github.com/advisories/GHSA-82fw-gwwq-j7x9)).
