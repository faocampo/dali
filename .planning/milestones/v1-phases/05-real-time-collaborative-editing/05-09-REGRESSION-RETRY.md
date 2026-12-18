# Phase 5 regression follow-up

On 2026-12-18 the user accepted Phase 5 with its documented limitations and discarded the 20-participant load test (999.9). Capacity remains unverified. See [verification](05-VERIFICATION.md) for the final scope.

## Historical record

The user reopened ordinary regression on 2026-12-17. The separate 20-participant simultaneous editing test remains deferred to 999.9. The roster projection fixture exercises overflow with synthetic presence clients. It provides no concurrency or load acceptance.

## Scope and reproducibility

The [replay inventory](05-09-REPLAY.tsv) (one row per project, file and test title) covers 285 ordinary and six supplemental nonpasses. The replay starts at revision `22a6675` with local collaboration and fixture changes. Each run uses a separate port offset, synthetic accounts, one worker per runner and zero automatic retries. Multiple runners can operate concurrently. Development-server probes are diagnostic. Production cases use a Vite build.

The default Firefox 153 failed before page creation in both cached and fresh installs. Headed startup failed too. Firefox 151 had the same headless timeout. System Firefox 163 opened over BiDi, but several routed requests stalled. The comparison run uses Playwright Firefox 162 from an isolated Playwright 1.66.0 browser install with the repository test runner. Set the Firefox project's launchOptions.executablePath to the isolated browser executable. This matches the original comparison version and leaves the default configuration unchanged. Keep 999.24 open.

Select inventory rows by project, file and title with Playwright's --test-list. The international label case ending in a split UTF-16 surrogate requires a separate title-prefix search. Re-run the [acceptance map](05-ACCEPTANCE.md) (28 state rows) with the collaboration access, fork, history, presence and UI suites. A pass on this subset does not certify the full ordinary suite.

## Findings

- The responsive header dismissed the outer menu during roster interaction. Keep its actions available on resize and give the open roster the first Escape. Restore full-sized collaboration and sharing targets and contain the hidden announcement.
- The note size selector competed with the generic gesture reservation. Finish typing before reserving the selected notes and verify both peers receive the new scale.
- A stale request and cross-tab account change could revalidate twice. Preserve the original recovery identity through the second check. Verify the previous tab loses its editor, pending downloads stay suppressed and late acknowledgments cannot restore Saved.
- WebKit left the retry button unfocused. The trace showed a successful quota recovery followed by Save details intercepting Reconnect. Focus retry explicitly, transfer focus to the heading on success and assert Escape closes the panel before reconnecting.
- Wait for native text editing to finish before checking document updates. Count disconnects before inducing failed polls. Wait for the library before leaving it to avoid interrupting session reads. Exercise HTTP conflicts directly and keep browser diagnostics strict.

## Verification

Every recorded nonpass has a passing observation. The changes are collected in `b3b71cdeeea49597891aa2fb788a4c2f694abc28`. Verification was incremental on a working tree with earlier uncommitted fixture and application changes. This is a replay of the outstanding inventory. Earlier passes remain scoped to their original revisions. A clean, single-revision run of the entire browser suite remains unverified.

| Project | Distinct cases with passing evidence |
|---|---:|
| Development Chromium | 2 |
| Production Chromium | 22 |
| Access Chromium | 9 |
| Production WebKit | 31 |
| Production Firefox 162 | 227 |
| Total | 291 |

### Run key and limits

- The initial non-Firefox replay (`final`) passed 62/64 in 9.7 minutes. Follow-ups covered the WebKit retry focus and cold restart. The latter now waits for the matching background layout release before comparing exact topic bounds, hierarchy and image bytes.
- The initial Firefox runner (`moz`) was stopped after 23.9 minutes with 141 passes, ten failures, one interrupted duplicate and 74 unrun in that process. Separate runs covered its remainder, including the interrupted disconnect case. The later-file subset (`tail`) passed 64/68 in 8.2 minutes. The final reservation and receipt subset (`last12`) passed 12/12. The international label prefix was checked separately (`repeat`).
- The collaboration matrix (`matrix`) passed 72/72 in 12.9 minutes. Each engine ran 24 scenarios covering 28 mapped UI states. This included focus, roster resize, conflict feedback, reconnect, personal history, held and lost fork receipts, download failures and revoked access. The fork assertions check that the source remains unchanged and the private copy is independent.
- The focused reruns overlap the inventory. Sharing and drawing (`interactions`) passed 30/30, narrow recovery and collaboration (`narrow-check`) 21/21, and repeated account notification and download suppression (`identity`) 6/6. The three restart checks (`bounds-check`) and three contrast checks (`contrast2`) passed within mixed-result runs. Firefox needed native dialog dismissal disabled while grant operations were unresolved. Contrast checks now read normalized sRGB channels and alpha, preserving the existing thresholds.
- Delete, paste and resize (`fences`) passed 9/9. The editor waits for the preceding drag release and selects the note from an empty canvas selection. Chromium exercised native clipboard access. Firefox and WebKit used simulated clipboard transfer. Firefox's SVG probe of an empty plain-text flavor emits a parser diagnostic. The test asserts that exact diagnostic for the active URL and checks the HTML object converges on both peers.
- Client and server type checks passed. Client tests passed 694/694 in 12.41 seconds and serialized server tests passed 787/787 in 279.40 seconds. The production build passed and Astryx reported 25 passes with zero warnings or failures.

### Required review

Plan 05-09-03 requires human acceptance. With two accounts, inspect the roster at native 200% zoom and check whether the editing conflict and overlapping toolbars are readable. Undo one person's change while preserving the other person's work. Disconnect and reconnect after conflicting edits, review the recovery choices, then revoke access and check the old editor disappears. Record acceptance or remaining issues. The separate load test stays deferred to 999.9. Retain the earlier 999.7 and 999.24 limits.
