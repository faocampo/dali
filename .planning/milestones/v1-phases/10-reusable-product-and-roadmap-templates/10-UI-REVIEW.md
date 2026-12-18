# Phase 10 — UI Review

**Audited:** 2026-11-13
**Status:** Final-candidate visual audit complete with warnings. Original template focus/status blockers are corrected. Phase acceptance remains open because a separate WebKit timer-request cleanup diagnostic and native/evidence obligations remain unresolved; no new exception is authorized.
**Baseline:** [10-UI-SPEC.md](10-UI-SPEC.md) (approved visual, interaction and state contract), [10-CONTEXT.md](10-CONTEXT.md) (approved product and storage decisions), and [10-12-PLAN.md](10-12-PLAN.md) (current-candidate verification obligations).
**Candidate:** `3cc549440f74c88120d46c01addbb4c74e4b0f65` plus preserved shared-checkout changes; final source inventory `5beb207bbd2a2ca80f68fe90f66fc8b88fb03fc074f6439532ed0b8c4008cd3a`. Original full-gate inventory `f3d46d7819695e0586f39cf9cfd916ec117212457c0f47e77e697b5b92c11e97` remains historical evidence. Line references below identify the originally inspected source unless a correction is explicitly described.
**Screenshots:** Captured by the orchestrator's browser gate and inspected directly: 21 Chromium state/viewport images plus two Firefox gallery images. Coverage is partial across the full contract.
**Interaction captures:** Dedicated GSD interaction capture off (configuration absent). Supplied test captures cover seven Chromium state cases at three viewport/scaling settings and Firefox gallery desktop/mobile. No additional browser or server was launched by this reviewer.

## Evidence and Limits

Actual visual inspection covered `dali-10-06-gallery-desktop.png` and `dali-10-06-gallery-narrow.png`, supplied from the passing initial gallery case of the current browser gate. Capture files remain outside publishable repository content. The existing UI-review ignore file covers PNG, WebP, JPEG, GIF, BMP, TIFF and the interaction directory. This reviewer did not initiate captures or alter source/tests.

The desktop capture shows three equal columns within a centered gallery; the narrow capture shows one column, a visible heading and Close templates control, two tabs, a persistent search label, and an eight-template count. Both show contained composition previews, subordinate description text, and a restrained active-tab accent. No horizontal clipping is visible in the captured mobile region. Lower cards extend beyond the captured region; these images do not establish offscreen scroll reachability, focus containment, footer access, safe-area behavior, or 200% zoom.

The subsequent manifest supplied 21 Chromium images: UI-03 (entry overflow), UI-08 (populated gallery), UI-18 (detail overflow), UI-25 (empty capture), UI-30 (populated capture overflow), UI-37 (delete confirmation overflow), and UI-41 (unconfirmed rename overflow), each at 1440px, 320px and CSS 200%. Every baseline image was inspected through the image-viewing tool. UI-03/UI-08 mobile captures have identical hashes; they are two case artifacts showing the same rendered scene, not independent visual variety. The exported `10-VISUAL-REVIEW.html` is a supporting capture viewer, not proof of acceptance. The manifest retains image hashes and original case attribution outside publishable content.

The orchestrator reports the terminal full gate as 396 unique cases: 376 passed, 20 failed, zero skips and zero retries. All 42 state-matrix cases passed in each of three engines (126 assertions/cases); visual inspection here covers the supplied seven Chromium cases, not all 42 states or all engines. A passing matrix does not override the separate focus failure.

**Historical intermediate refresh:** The first focus-corrected three-engine run completed 90/96 passing; a prerequisite follow-up passed 6/6. The resulting 93/96 latest-identity union retained deletion focus, unknown-save teardown and the approved Firefox fullscreen exception. Those totals are historical, not the final candidate's verdict; original failures remain preserved.

**Final lifecycle refresh:** Deletion now targets the approved My templates heading and passes 3/3 engines. The unchanged unknown-save scenario plus restored-page no-mutation probes pass 6/6. The remaining affected regression set completed **38/39**: WebKit frame/image business assertions passed, but strict cleanup reported an access-control error on the board timer request. That separate diagnostic is under investigation; no source fix or deferral is claimed. Fresh final Chromium UI 42 plus interaction 6 completed **48/48**, producing the latest 21-image manifest and `10-VISUAL-REVIEW.html` (synthetic capture viewer). These are distinct bounded runs, not one full green matrix. Independent verification currently reports **70/79 must-haves verified**, with native/evidence obligations pending; see [10-VERIFICATION.md](10-VERIFICATION.md) (requirement truth audit) and [10-EXECUTION-EVIDENCE.md](10-EXECUTION-EVIDENCE.md) (preserved failures and final scoped runs).

The final lifecycle manifest was compared with the preceding focus-corrected manifest: **eight images changed and all eight were directly inspected**—desktop UI-03/UI-08/UI-18/UI-37/UI-41, UI-37 at 320px and CSS 200%, and UI-41 at 320px. The other 13 retain previously inspected hashes. The visible My templates heading now supplies the contract's named empty-list focus destination; at 320px it wraps cleanly beside Close templates. Management actions remain visible and the prior hierarchy/color/spacing observations persist. Screenshots establish appearance, while the focused tests establish actual heading focus. No claim is made that all 21 final files were reopened. No browser process or source edit was initiated by this reviewer.

Detector results, source inspection, browser assertions and direct image inspection remain distinct evidence. At 320px, detail/capture/delete/unconfirmed-rename screenshots show readable wrapped text and visible actions. Gallery screenshots show the lower scrolled list; its header is outside that region. `tests/templates-ui.spec.ts:71–80` scrolls each control into view before capture, so these are not initial-paint screenshots. CSS 200% uses `document.documentElement.style.zoom = '2'` at 1440×1000 (`:82–89`); its assertions check horizontal overflow and width, not every control's vertical reachability. Detail and populated-capture CSS-zoom images show only a middle region with actions outside the frame. This proves enlarged partial rendering, not complete zoom interaction acceptance.

No 707px image was supplied for direct inspection. Long names, omissions, required-image failures, replacement, focus transitions and other states retain test/source-only coverage in this audit. Physical native zoom, IME, touch and native fullscreen Escape require separately recorded human outcomes. Five exact WebKit recovery deferrals remain under 999.18 and Firefox fullscreen under 999.19; neither disposition is expanded by this review.

The original Firefox insertion-focus failure at `tests/templates-native.spec.ts:137` is preserved as historical evidence and closed by the corrected all-engine results. The final Chromium management failure artifact was inspected directly: `tests/templates-management.spec.ts:59` expected My templates to own focus after deletion, but the selected tab remained inactive for 20 seconds. The WebKit unknown-save business assertions complete, while its strict interrupted-status-request teardown diagnostic repeatedly fails; this remains a runtime blocker rather than a proved duplicate-save/data-loss outcome.

## Pillar Scores

| Pillar | Score | Current evidence |
|---|---|---|
| 1. Copywriting | 3/4 | Specific visible labels; denied access receives misleading reconnect guidance. |
| 2. Visuals | 3/4 | Clear preview-first hierarchy; personal-card presentation omits distinguishing updated metadata. |
| 3. Color | 3/4 | Restrained palette; successful placement is rendered in danger red. |
| 4. Typography | 3/4 | Approved three sizes/two weights; clamped names lack an explicit focus/touch disclosure implementation. |
| 5. Spacing | 2/4 | Card inset, available-width breakpoints and safe-area handling diverge from contract. |
| 6. Experience Design | 2/4 | Template focus/status corrections pass; full zoom/native evidence and a separate runtime cleanup diagnostic remain unresolved. |

**Overall: 16/24.** Experience Design improves to 2/4 on corrected focus/status evidence. Its remaining verification and scaling gaps prevent a higher score. This is a scoped UI audit, not phase acceptance.

## Top 3 Priority Fixes

1. **Close the responsive contract and evidence gaps.** Correct available-width grid thresholds, safe-area parity and card inset; obtain complete control-reachability evidence at scaling while retaining native physical zoom as pending.
2. **Distinguish permission denial from connection loss.** Use the approved state-specific guidance so users do not retry reconnection for an authorization denial.
3. **Use neutral/success styling for insertion status.** Preserve danger red for failures; the confirmed successful-placement notice still inherits error styling.

## Detailed Findings

### Pillar 1: Copywriting (3/4)

- **WARNING — Permission and connection states are conflated.** `src/templates/TemplateGallery.tsx:195` renders reconnect instructions whenever `writable` is false, including a confirmed board-creation denial or retained read-only board access. `src/templates/TemplateCaptureDialog.tsx:143` similarly asks the user to reconnect to a writable board. Approved copy distinguishes “Your account cannot create new boards.” and “Your access changed. Editing actions are unavailable for this board.” Preserve those distinctions and reserve reconnect guidance for lost connectivity. Source-derived; denied-state rendering remains pending.
- **WARNING — Duplicate personal names lack the approved distinguishing metadata.** `server/templates/routes.ts:50` returns `updatedAt`; `src/templates/TemplateGallery.tsx:63` discards it and `src/templates/TemplateDetail.tsx:6` omits it from the gallery type. Cards render the repeated “Saved canvas content” fallback at `src/templates/TemplateGallery.tsx:188`. Carry the available updated metadata into personal cards so identical names can be distinguished. This is a quality/contract gap; preview inspection remains available.
- **Observed:** Both supplied images show Templates, Built-in, My templates, Search templates, Close templates, destination context, and the correctly pluralized template count. Visible descriptions explain each composition's purpose.

### Pillar 2: Visuals (3/4)

- **Observed:** Desktop previews precede bold card names and subordinate descriptions. Mobile maintains that order. The close control is visible in both initial captures. Synthetic composition content is contained rather than cropped in the inspected previews.
- **WARNING — Personal-card hierarchy lacks distinguishing metadata.** The card behind UI-37/UI-41 shows the generic “Saved canvas content” subtitle. The confirmed source omission described in Copywriting leaves otherwise identical names without the approved updated metadata. Preserve the existing hierarchy and use that subordinate slot for the available timestamp/revision context.
- **Observed:** UI-18 and UI-30 show contained roadmap previews with count summaries; UI-25 shows empty guidance beside the relevant form; UI-37 shows explicit delete consequences; UI-41 gives Check status clear emphasis while Keep name is disabled. All retain the existing modal visual language. A visible violet card focus outline in UI-08 and field outlines in UI-25/UI-30 remain unclipped in the inspected images.
- **Limits:** Omission findings, required-image failures, replacement and long-name states were not supplied as images. Small authored text within thumbnails is supplementary; detailed previews remain paired with text. Offscreen control reachability is not inferred from a static frame.

### Pillar 3: Color (3/4)

- **Source evidence:** `src/templates/templates.css:18–21` reserves accent for primary buttons and focus; `:48` uses the approved selected-tab ink/tint. Warning findings use warning tokens at `:26`, errors use danger ink at `:31`, and deletion uses danger ink at `:67`. The two literal color fallbacks at `:48` match the contract. These are manual CSS components, so Tailwind usage counts are inapplicable.
- **Observed:** The inspected gallery uses white surfaces, subtle lavender preview/tab areas and one accented selected tab. Authored preview colors are outside the chrome accent budget. No pixel-area 60/30/10 measurement or rendered contrast result is claimed.
- **WARNING — Successful insertion feedback uses error color.** UI-30 desktop shows “Template placed beside existing content. Board save status is shown separately.” in danger red. `src/canvas/BlockSuiteCanvas.tsx:236,446` uses the same `canvas-feedback` class for status messages that `src/index.css:1782,1897` colors with `--dali-danger`. Add a neutral/success status variant while preserving danger styling for actual alerts. The red success message conflicts with the contract's semantic color roles and suggests a failure even though insertion succeeded.
- **Observed:** UI-25 error text, disabled Save template, UI-37 danger-labeled deletion, UI-41 neutral Check status and violet field/card outlines are visually differentiated. Exact rendered pixel contrast ratios were not measured; this score is not a WCAG certification or a precise 60/30/10 area claim.

### Pillar 4: Typography (3/4)

- **Source evidence:** `src/templates/templates.css:4,9–11,16,54–55` declares the approved three chrome sizes (12/14/16px), two weights (400/600), body line height 1.5 and heading line height 1.25. Canvas-authored thumbnail text is excluded from this chrome count.
- **WARNING — Full-name disclosure needs explicit verification.** Cards clamp names to two lines at `src/templates/templates.css:54`; `src/templates/TemplateGallery.tsx:187–188` supplies a full accessible button name and a native `title` attribute. The approved contract also requires focus/touch-accessible full-name disclosure. Opening detail provides a full heading, but the source does not establish a separate focus/touch disclosure behavior on the card. Inspect long-name and touch states before deciding whether existing detail navigation fulfills the intended review path.
- **Observed:** Gallery labels, detail summaries, empty guidance, delete consequences and unknown-outcome text remain legible in the inspected 320px captures. Buttons grow and wrap; body copy does not visibly collide. Long-name disclosure remains unobserved, and the card source relies on `title` plus detail navigation rather than an explicit focus/touch disclosure.

### Pillar 5: Spacing (2/4)

- **WARNING — Card inset differs from contract.** `src/templates/templates.css:52` sets card-button padding to 8px; the approved spacing table specifies a 16px card inset. The desktop image visibly uses the tighter inset. Use the agreed 16px inset and recheck preview size and card density.
- **WARNING — Column switches use viewport width rather than the contracted grid width.** `src/templates/templates.css:71–72` switches at 719px/511px viewport width. With the gallery's 32px outer gutters and 32px body padding, a 720px viewport yields approximately 656px grid width while retaining three columns; the contract requires at least 688px for three columns. Likewise, the two-column switch can occur below the required 480px available width. Use actual available-width thresholds; validate immediately around both boundaries. The supplied 1280/390px images do not exercise these boundary defects.
- **WARNING — Safe-area handling is inconsistent.** Base capture/management max-height at `src/templates/templates.css:2` subtracts 32px but omits safe-area insets; gallery overrides at `:38` include them. Apply the approved deductions consistently and inspect short/coarse-pointer viewport states.
- **Evidence limitation — reachability:** Header is in ordinary flow (`src/templates/templates.css:7–8`) while footer is sticky (`:34`). Scrolled UI-03/UI-08 captures hide the header, and CSS-zoom detail/capture captures omit actions from the visible frame. These observations do not prove the controls cannot be reached. Short-height, software-keyboard, safe-area and native 200% interaction remain acceptance gaps. Visible 320px capture/confirmation controls stack within 16px outer gutters.

### Pillar 6: Experience Design (2/4)

- **Source evidence:** Gallery has distinct loading/error/empty branches (`src/templates/TemplateGallery.tsx:183–191`), debounced result count (`:91`), tabs with directional keys (`:178`), guarded mutations and neutral unknown-outcome Check status (`:195–196`). Capture presents exclusions, explicit omission acknowledgement and preserved-name validation (`src/templates/TemplateCaptureDialog.tsx:135–153`). Management focuses the safe delete action and handles revision conflict (`src/templates/TemplateManagementDialog.tsx:33,47,89–97`). Thumbnail rendering failure can retain validated content (`src/templates/preview.ts:57–63`). Component presence does not prove successful runtime behavior.
- **Resolved historical blocker — Insertion focus and saved-card handoff.** Original Firefox `tests/templates-native.spec.ts:137` failed on an inactive canvas host. The Gallery/Capture correction makes modal cleanup own the close destination and moves saved-card handoff to committed rows with an actual-focus check. Corrected scenarios pass in Chromium, Firefox and WebKit. The prior failure is retained; this closure does not extend to management deletion or native fullscreen.
- **Resolved historical blocker — Delete completion focus.** The prior tab-focus assertion failed after deletion. Test and implementation now follow approved E6: next/previous surviving card, or My templates heading when empty. Focus intent waits until committed personal rows exclude the deleted ID, avoiding focus on a stale connected card. The three-engine deletion checks pass; the final UI-37/UI-41 images show the named heading without new visible collisions.
- **Resolved historical blocker — Unknown-save status lifecycle.** Component/page lifetimes now invalidate retired asynchronous work, and restored pages revalidate authority without submitting a mutation. The original unknown-save scenario remains unchanged and passes alongside no-mutation restoration probes across three engines (6/6). Original diagnostics and failed intermediate tests remain in execution evidence; no broad suppression or new exception closes them.
- **WARNING — Full interaction acceptance remains incomplete.** CSS 200% assertions do not prove every control's vertical reachability, and physical/native zoom, IME, touch and Escape remain unobserved. The remaining WebKit frame/image regression passes business assertions but fails strict cleanup on a separate board timer request; this is an unresolved runtime verification gate, not a demonstrated template data-loss or visual defect. The six existing approved deferrals remain narrowly scoped. The orchestrator verified that the persistent Owner/Editor/Viewer native-review fixture is ready; physical outcomes and native acceptance remain unobserved.
- **Pending:** Exact initiating-control focus restoration, modal isolation, tab containment after updates, permission-loss cleanup, recoverable unknown outcomes, actual image failure, narrow controls and fullscreen behavior across the current candidate.

## Impeccable Technical Audit

The Impeccable audit playbook was applied to the same evidence in **Operate** mode, preserving the approved compact product UI. Context loading found the incumbent `DESIGN.md` (shared Dali design system) and no product/surface brief; the approved Phase 10 contract supplied task authority. No design replacement was proposed.

**Implementation integrity verdict: PASS for coherent product-specific structure; acceptance remains conditional.** The gallery, form, confirmation and recovery surfaces share tokens and native semantics. Required template focus/status defects have passing corrections; spacing/copy/semantic-color warnings and evidence limits remain. The baseline bundled detector returned `[]` for the four template React components and template stylesheet. The orchestrator also verified a final-source detector run exited 0 without findings. These are mechanical checks, not proof of visual quality, runtime correctness or accessibility; direct image inspection and the separate runtime outcomes remain the basis of this review.

| Dimension | Score | Evidence |
|---|---|---|
| Accessibility | 3/4 | Labels, semantics, visible outlines and corrected focus destinations; full-name/native-input evidence remains bounded. |
| Performance | 3/4 | Preview work is serialized and disposed, but every mounted gallery card eagerly loads/renders even below the viewport. No timings or interaction latency were measured. |
| Responsive Design | 2/4 | Inspected 320px forms/actions fit; specified grid thresholds, safe-area parity and complete zoom evidence have gaps. |
| Theming | 3/4 | Shared approved light-theme tokens; insertion status inherits danger color. Dark mode is outside this contract. |
| Implementation Integrity | 3/4 | Coherent manual system and corrected lifecycle/focus; metadata and semantic-copy warnings remain. |
| **Total** | **14/20** | **Good; address responsive weakness and remaining acceptance evidence.** |

### Prioritized findings and recommendations

This table groups repeated observations above into eight current issues rather than counting each pillar mention again. Counts: **P0: 0; P1: 1; P2: 6; P3: 1.** GSD classification is **eight WARNING issues; no remaining confirmed task-blocking visual defect**. Unobserved checks are evidence limits, not invented defects. Corrected insertion/deletion focus and template-status lifecycle failures remain historical. The separate nondeterministic runtime diagnostic remains an acceptance limitation outside this visual-defect count.

| Priority | Issue / category | Impact and evidence | Concrete follow-up |
|---|---|---|---|
| P1 | Complete zoom validation / Responsive | Required controls have no vertical reachability assertion after CSS zoom; UI-18/UI-30 captures omit actions. The test's horizontal checks cannot establish the full accepted zoom flow. | `$impeccable adapt`: add bounded vertical/control reachability evidence at CSS scaling; retain physical native zoom as a human check. This is a verification gap, not a confirmed inaccessible control. |
| P2 | Permission-specific guidance / Implementation Integrity | Reconnect copy masks confirmed authority denial; source references in Copywriting. | `$impeccable clarify`: render the approved denial, downgrade and offline strings from distinct states. |
| P2 | Distinguishing personal metadata / Implementation Integrity | Generic subtitle loses available updated metadata for duplicate-name selection; UI-37/UI-41 and list mapping. | `$impeccable clarify`: carry `updatedAt` into the existing metadata slot. |
| P2 | Success/error semantics / Theming | Successful placement appears danger red in UI-30. | `$impeccable colorize`: add a neutral/success status variant, preserving true error colors. |
| P2 | Available-width grid thresholds / Responsive | Three/two columns activate before the contracted grid content width. | `$impeccable adapt`: use actual available-width thresholds and inspect both boundaries. |
| P2 | Safe-area parity / Responsive | Capture/management omit the gallery's safe-area deductions. No physical clipping is claimed. | `$impeccable adapt`: use the same safe-area-aware maximum height and check affected layouts. |
| P2 | Full-name disclosure / Accessibility | Clamped card names expose an accessible name and pointer title, while focus/touch disclosure beyond entering detail remains unverified. | `$impeccable harden`: verify an explicit keyboard/touch full-name path and document whether detail navigation satisfies it; add disclosure only if needed. |
| P3 | Card inset / Implementation Integrity | 8px rather than approved 16px; task remains usable in inspected captures. | `$impeccable layout`: restore approved inset and confirm preview/card density. |

**Performance recommendation (not counted as a measured defect):** `src/templates/TemplateGallery.tsx:186–188` mounts all thumbnails; `src/templates/TemplateDetail.tsx:55–70` immediately fetches and serializes their native renders. UI-03 desktop still shows two “Preparing preview…” placeholders while earlier cards are ready. For many personal items, profile this path and consider viewport-based loading through `$impeccable optimize`; current captures establish progressive loading, not unacceptable latency.

**Patterns to preserve:** explicit private scope and destination, preview-first cards, real native composition previews, textual content counts, persistent labels, action-specific confirmation text, neutral receipt checking, and bounded single-column forms. Patterns to correct are shared status/error styling and responsive decisions based on viewport width rather than available component width.

**Bounded follow-up:** Address the prioritized warnings and outstanding evidence within approved scope, then use `$impeccable polish` for one confirmation pass. Broader product redesign is outside this review. Final-source Chromium 48/48 does not erase an unrelated strict-runtime failure or establish physical/native input outcomes. Phase acceptance remains open.

## Files Audited

- `.planning/phases/10-reusable-product-and-roadmap-templates/10-UI-SPEC.md` (approved visual and state requirements).
- `.planning/phases/10-reusable-product-and-roadmap-templates/10-CONTEXT.md` (product and storage decisions).
- `.planning/phases/10-reusable-product-and-roadmap-templates/10-12-PLAN.md` (final verification obligations).
- `src/templates/templates.css` (template modal, card and responsive styling).
- `src/templates/TemplateGallery.tsx` (gallery, insertion and recovery integration).
- `src/templates/TemplateDetail.tsx` (content loading and preview states).
- `src/templates/TemplateCaptureDialog.tsx` (capture, omissions and save states).
- `src/templates/TemplateManagementDialog.tsx` (rename, replacement and deletion states).
- `src/templates/preview.ts` (synthetic preview rendering and summaries).
- `src/templates/types.ts` (supported content envelope).
- `src/styles/tokens.css` (shared visual tokens).
- `server/templates/routes.ts` (available personal-template metadata).
- `src/canvas/BlockSuiteCanvas.tsx` (insertion status integration).
- `src/templates/native.ts` (insertion focus site).
- `src/index.css` (shared feedback color).
- `tests/templates-ui.spec.ts` (capture sequence and scaling assertions).
- `tests/templates-native.spec.ts` (failed post-insertion focus assertion).
- `tests/templates-management.spec.ts` (remaining deletion-focus failure).
- `DESIGN.md` (incumbent design tokens and interaction conventions).

**Recommendation count:** Three priority workstreams; eight grouped warnings, with the former template blockers corrected. Optional performance profiling and the separate runtime diagnostic are not counted as confirmed visual defects.

## Final Runtime Diagnostic Addendum

After the 38/39 affected regression run, the unchanged external WebKit frame/image diagnostic passed **1/1** under strict error collection. It observed five successful timer GET responses, including a post-reload request shortly before close. Source remained unchanged. This bounded repeat is evidence that the failure is nondeterministic; its root cause is unproven. The original timer access-control cleanup failure is preserved, with no claimed fix, automatic deferral or single-green-run substitution. Final Chromium **48/48** and the visual findings above remain valid within their stated scope.

No `components.json` or third-party registry is present; registry block inspection is inapplicable.
