---
phase: 15
status: awaiting_review
nyquist_compliant: true
wave_0_complete: true
---
# Phase 15 validation

The [first plan](15-01-PLAN.md) (dependencies and compatibility) and [second plan](15-02-PLAN.md) (studio theme and visual review) cover AST-01 and AST-02. The user's visual checkpoint is recorded in the [UI review](15-UI-REVIEW.md) (desktop and phone observations).

## Automated evidence

| Scope | Command or suite | Result |
|---|---|---|
| Dependencies | CLI initialization, theme list, installation, generated registry, npm resolution and lock dry run | One React runtime. Versions and warnings are recorded in the [setup summary](15-01-SUMMARY.md) (React and BlockSuite compatibility). |
| Static and packaging | `npm run typecheck`, `npm run typecheck:server`, `npm run build` | Passed. Existing large-chunk warning. The default build and browser build had matching JavaScript entry hashes. |
| Theme | `npx astryx doctor --built dist` | 25 passed, zero warnings or failures, 12 informational items. Checks include bundled styles. The output-folder check omits JSX source analysis. |
| Working checkout | `npm test` and `npm run test:server` | 689/689 client and 787/787 server. The server run preceded the final client-only Fit change. |
| Isolated source from `ff907ed` | Both TypeScript checks, production build, client and server suites | Passed, 689/689 client and 785/785 server. Two additional asset-proxy tests belong to existing uncommitted collaboration work. |
| Library and editor | [Studio](../../../../tests/studio.spec.ts) (template creation, thumbnails, keyboard and Fit), [library](../../../../tests/board-library.spec.ts) (compact header and focus), [controls](../../../../tests/canvas-controls-accessibility.spec.ts) (accessible names and reachability), [templates](../../../../tests/template-tool.spec.ts) (three widths), [shapes](../../../../tests/classical-shapes.spec.ts) (right-side creation and Undo) and [Follow](../../../../tests/follow-me.spec.ts) (Fit detaches) | 10/10 per engine, 30 total |
| Agent access | [Agents](../../../../tests/agents.spec.ts) (two consent and editing journeys) and [access boundaries](../../../../tests/access-boundaries.spec.ts) (three permission and replay checks) | 5/5 per engine, 15 total |
| Scheduling | [Gantt editor](../../../../tests/gantt-editor.spec.ts) (editing interactions) and [integrated chart](../../../../tests/gantt.spec.ts) (saved boards, access, export, recovery, shared edits and history) | 24/24 per engine, 72 total |

The final production browser runs used the same build with existing local collaboration edits, synthetic accounts, isolated origins, one worker per suite and no retries. Chromium ran in Pacific/Kiritimati, Firefox in Pacific/Pago_Pago and WebKit in America/New_York. Firefox used the isolated Firefox 162 executable. The total is 117/117 across the three engines. To repeat the selected cases, run the production projects with the filters below and the locally available browser executables.

```sh
npm run test:browser -- tests/board-library.spec.ts tests/template-tool.spec.ts tests/classical-shapes.spec.ts tests/studio.spec.ts tests/canvas-controls-accessibility.spec.ts tests/follow-me.spec.ts --grep '@library-compact|fit-control detaches|studio library|canvas controls stay named|Unified template tool|selected square side arrow creates one attached shape to the right' --project=prod --project=prod-firefox --project=prod-webkit --workers=1
npm run test:browser -- tests/agents.spec.ts tests/access-boundaries.spec.ts tests/gantt.spec.ts tests/gantt-editor.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1
```

## Isolated browser check

The isolated build passed the same 117 cases as the working checkout. The 548 tracked files in the application, server and test trees and selected package and build configuration files matched `ff907ed` byte for byte. The isolated run used the same dependency installation as the working checkout.

| Production project | Library and editor | Agents and access | Gantt | Total |
|---|---:|---:|---:|---:|
| Chromium | 10 | 5 | 24 | 39 |
| Firefox | 10 | 5 | 24 | 39 |
| WebKit | 10 | 5 | 24 | 39 |

The isolated build passed 26 Astryx checks with 11 informational items and zero warnings or failures. The smaller project scan also checked 20 component props. The browser journeys exercised button actions that the static scan could not determine.

Chromium desktop and phone editor captures matched the working checkout byte for byte. The two library previews showed the same layout with new board timestamps. An unused development server rejected the ignored snapshot directory as expected. The production previews used their own origin and the development server restriction remained in place.

## Short-screen coverage

The 117-case matrix included a 320px library and a 390px editor. The [studio tests](../../../../tests/studio.spec.ts) (template creation plus a new 320 × 568 editor case) and [header regression](../../../../tests/header-native-refinement.spec.ts) (resize, overflow, voting and timer continuity) passed 9/9 on the same working production build. Three cases repeat the original studio journey. Six add coverage to this phase, for 123 distinct browser cases on the working checkout.

The new case opens the overflow menu with Arrow Down, checks Timer focus, reaches Share board with End and restores focus with Escape. Tab moves from Add mind map to Layers. The focused Layers button clears the zoom strip and Enter opens the inspector. Both TypeScript checks passed with the test change.

```sh
npm run test:browser -- tests/studio.spec.ts tests/header-native-refinement.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1
```

## Earlier observations and repairs

The [setup summary](15-01-SUMMARY.md) (baseline failures and reruns) preserves the initial Firefox hover failure, Gantt timeout, unusable test port, outdated account locator and 320px header wrap. A subsequent run passed 21/27 shell cases and 66/72 scheduling cases. A five-pixel tool rail overflow and interrupted requests when leaving the authenticated library were reproducible. Adjusting fine-pointer geometry, keeping transient sign-in text on the system font and waiting for the library and fonts to finish loading corrected these issues. Diagnostic checks remained enabled.

The next run passed 27/27 shell, 15/15 access and 72/72 Gantt cases. The phone screenshot then revealed a rail overlap after Fit. Both menu and viewport actions now share the measured Fit command. A position assertion and the existing Follow check were included in the final 117-case run. The 20-participant load test remains deferred under 999.9. These are local, focused results.
