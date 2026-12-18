# Gantt editor verification and storage decision

On 2026-12-15, revision `868c810` completed the editor task in [Plan 13-01](13-01-PLAN.md) (editor, storage choice and first saved chart). The [editor](../../../../src/gantt/GanttEditor.tsx) (fields and draft handling) and [timeline](../../../../src/gantt/Timeline.tsx) (scrolling and gestures) operate on a controlled set of tasks. The [browser fixture](../../../../tests/gantt-editor-harness.tsx) (synthetic in-memory changes) exercises this boundary. Production toolbar integration, board admission, live reservations, history, export, template insertion and cold reopen remain pending. The four phase requirements remain open.

## Local results

| Check | Evidence and scope |
| --- | --- |
| Calendar | [Calendar cases](../../../../src/gantt/calendar.test.ts) (21 per zone) passed in Buenos Aires, New York, Kiritimati and Pago Pago. Includes same-day and weekend spans, leap years, invalid and reversed dates, daylight-saving boundaries, clipping, snapping, resizing and year limits. |
| Browser | [Editor journeys](../../../../tests/gantt-editor.spec.ts) (nine scenarios per engine) passed 9/9 in Chromium and 9/9 in WebKit with the project's Playwright configuration. The tests bundle the editor independently of the production board. |
| Browser behavior | Create, correct, edit and remove. Move and resize over leap day. Cancel via Escape, pointer cancellation and lost capture. Scroll continuously with a pinned label column and jump to Today. Simulate a peer change or permission loss with a draft and during a drag. Retry a long name at 360px. Navigate to both calendar limits. Hold a save request, submit again and restore focus after one confirmation. |
| Baseline and regression | Client tests 688/688. Server tests 771/771. Both TypeScript checks passed. The browser run built the production application. The server suite exercised existing storage and collaboration code, with Gantt persistence still pending. |
| Visual check | Inspected desktop and 360px views. The narrow view keeps the close control on the right and lets the form scroll vertically. Verified local preview creation and reset in Chromium and WebKit with network requests blocked. |

## Failed probes and repairs

- The first year-limit check failed in both engines. A jump to December 9999 measured the new scroll offset against the old date origin. Aligning the origin before measuring restored both limits. The expanded run passed 16/16.
- A held save left the Add task button unfocused on WebKit. Pointer activation could leave the document body focused. The form now keeps its actual trigger and restores it after rendering. Focus checks passed eight repeated cases, followed by the full 18/18 editor run.
- Firefox failed before running editor assertions. Both the installed and freshly downloaded pinned browser timed out during launch. Temporary profile and software-rendering retries also failed. Startup logs reported a macOS sandbox extension error and a graphics framebuffer error. Their causal role is unconfirmed. Firefox remains unverified. Re-run the full editor and board suites there during release checks.
- Reproduce the editor check with `npm run test:browser -- tests/gantt-editor.spec.ts --project=prod --project=prod-webkit`. Use `--project=prod-firefox` to check Firefox separately. Run `npm test -- src/gantt` with each listed zone.

## Decision D13-S1

[Storage research](13-RESEARCH.md#native-integration-and-decision-d13-s1) (representation and concurrency trade-offs) recommends a single chart with ordered tasks. Each person edits the chart in turn. The alternative gives tasks independent object identities and permits concurrent edits on separate rows. Changing between these models after release affects saved boards and reusable templates. Confirm the choice before starting the native binding. Keep the approved calendar and interaction decisions in either case.
