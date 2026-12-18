---
phase: 12-technical-diagram-palettes
status: passed
verified: 2026-11-28
requirements: [DIAG-01, DIAG-02]
score: 3/3 roadmap outcomes verified
---
# Technical diagram verification

Board editors can compose product flows, sequence diagrams, swimlanes and C4 architecture diagrams from 24 individual symbols and relationships or four editable examples. Attached arrows retain their endpoints through movement. Collaborators can reopen, copy and reuse the native objects.

## Roadmap and decision evidence

| Decisions | Tested outcome |
| --- | --- |
| D-01 to D-04, family content | Each example was inserted on a shared board. A second authenticated editor and a cold reopen showed matching labels, roles, owner identities and attached endpoints. The sequence example distinguishes solid calls and dashed responses. All four examples exported as PNG and survived capture and reinsertion through a private template. See the [catalog](../../../../src/diagrams/catalog.test.ts) (individual definitions) and [integrated browser suite](../../../../tests/technical-diagrams.spec.ts) (examples, export and template reuse). |
| D-05 and D-06, sequence editing | Rename, add and remove a conditional section. Move a participant with its lifeline while retaining the message levels. Cut and eraser exercise the native deletion path and the final-section guard. See the [operation suite](../../../../src/diagrams/edit-plan.test.ts) (compound plans and stale input) and [gesture suite](../../../../tests/diagram-gestures.spec.ts) (native interactions). |
| D-07 and D-08, swimlanes | Drop an activity into a different lane. Transfer or keep activities on lane removal and Undo the change. A concurrent membership change requires a fresh choice. See the [gesture suite](../../../../tests/diagram-gestures.spec.ts) (native movement and deletion) and [interface suite](../../../../tests/technical-diagrams-ui.spec.ts) (two-editor confirmation). |
| D-09 and D-10, discovery and placement | Browse and search four families, use a named symbol, and place it by pointer, at the view center or with the keyboard. Escape cancels placement. Viewers browse previews, and losing edit permission clears an armed placement without submitting it. A failed preview can be retried. A long multiline name survives reopening. See the [integrated browser suite](../../../../tests/technical-diagrams.spec.ts) (placement, permissions and reduced motion). |
| D-11 and D-12, connections and history | Draw a connection using its side handle or named keyboard endpoints. Reattach either end, cancel a blank drop, delete a connected object, and restore the original attachments with one Undo. A peer who removes a highlighted target cannot redirect the held arrow to the lane below it. A lost acknowledgement is reconciled against the saved graph. See the [gesture suite](../../../../tests/diagram-gestures.spec.ts) (native pointers and confirmed history), [integration suite](../../../../tests/technical-diagrams.spec.ts) (two-editor deletion) and [ownership checks](../../../../server/boards/diagram-footprint.test.ts) (stable reservation and history targets). |
| Independent copies | Duplicate and paste each family, verify fresh object identities, compare internal ownership and endpoints, wait for the copies to reach the second participant and reopen the board. See [portability checks](../../../../tests/diagram-portability.spec.ts) (native clipboard, duplication and durable graph identity). |

## Release checks

Product revision `d57737866e9bb36c90c9775c756e4d6fba2065ef`. The complete source and test file fingerprint is `fc19d9555eccbe3c6489320cb28658a5bb5aaf32ef48a2de8387134f24f8d24a`. The fingerprint combines sorted project-relative paths and their SHA-256 content hashes for the application, server, tests, package manifest, lockfile and TypeScript, Vite and Playwright configurations.

| Check | Final result |
| --- | --- |
| Frontend and server TypeScript, server production compilation, Vite production bundle | Passed |
| Complete client and server unit suites | 654/654 client and 768/768 server |
| Integrated diagram journeys, ordinary quick-add, polygon rotation and connector label regressions | 27/27 Chromium, 27/27 Firefox, 27/27 WebKit |
| Native gestures, compound selection, Cut, eraser, uncertain acknowledgement and confirmed Undo/Redo | 9/9 in each engine, 27/27 total |
| Keyboard, responsive sheet, fullscreen, native zoom, recovery and stale lane confirmation | 13/13 applicable. The native Chromium zoom test has two inapplicable project instances. |
| Four-family clipboard/duplicate journeys and WebKit navigation | 12/12 portability, plus 1/1 WebKit navigation. The WebKit navigation test has two inapplicable project instances. |
| Existing voting flows with the current card-label UI | 6/6 Chromium |

All 140 applicable browser checks passed on the publication build. The complete server run at the standard timeouts passed after the browser jobs finished. An earlier concurrent run passed 767/768 and timed out in the 60-second synthetic raster generation check. Earlier runs also hit timeouts in four disk-heavy backup and restore cases. The tests retain their original assertions and deadlines.

To repeat the browser checks, run Playwright with one worker against the production projects in the [browser configuration](../../../../playwright.config.ts) (engine, local services and strict runtime errors). Select the integrated diagram, UI, gesture, portability, connector-label and board-tool navigation suites. The ordinary quick-add and rotated-polygon cases come from [canvas feedback](../../../../tests/canvas-feedback.spec.ts) and [classical shapes](../../../../tests/classical-shapes.spec.ts). The [voting suite](../../../../tests/voting.spec.ts) exercises the existing facilitator and participant flows after the navigation correction.

The final source and test inventory was compared byte-for-byte with the Git index before the implementation commit. The publication check also resolved the README links, checked the PNG chunks and reviewed outgoing changes for private content.

## Corrections verified

- Cold reopen used to write connector label bounds calculated by the renderer. Diagram labels now initialize local layout before document hydration. The saved label, line style and endpoints remain editable.
- Undo of a freshly drawn connector intermittently included neighboring objects according to native map iteration order. The server now derives affected connectors and endpoints from the original selection. The gesture check waits for the server's acknowledgement of Undo and Redo.
- Independent review found native Cut, eraser and multi-selection paths that bypassed diagram ownership, and an arrow that could attach to an underlying lane after a peer removed its highlighted target. The regression cases exercise these paths through the canvas. Independent re-verification closed all three findings after inspection of the candidate and the passing three-engine checks.
- At native Chromium 200% zoom the initial short-window layout left little space for previews. The revised layout keeps a complete example preview and footer visible. The placement keyboard check also exercises Escape when a closing dialog returns document focus to the page body.
- WebKit reported a timer read failure during document replacement. A failed control run reproduced the outgoing-document error. The revised timer and voting background reads can finish through navigation, while scope disposal still aborts them. See [navigation checks](../../../../tests/board-tool-navigation.spec.ts) (outgoing requests during reload). The previously deferred Phase 10 uncertainty remains separately recorded.

## Verification scope

The [UI contract](12-UI-SPEC.md) specifies ten surfaces and 68 applicable states. The counts above refer to executed scenarios. Several states share a single end-to-end journey. Browser geometry and screenshots cover 390, 768 and 1456 pixels, the short sheet at real Chromium 200% zoom, and fullscreen dismissal. Chromium exercised the native clipboard. Firefox and WebKit exercised native payload handling through the test clipboard. Desktop WebKit ran through Playwright. Native Firefox/Safari zoom, physical touch, IME and spoken screen-reader output were outside these observations. The earlier project-level deferrals preserve their original scope.

The [README](../../../../README.md) (public capabilities and example board) links the supplied synthetic opportunity solution tree. The image is 3358 × 1998 pixels. Its compressed image data matches the supplied file, and its ancillary metadata was reviewed before publication.
