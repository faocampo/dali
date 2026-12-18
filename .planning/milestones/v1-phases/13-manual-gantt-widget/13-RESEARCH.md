# Manual Gantt implementation research

Research date 2026-12-15. The [accepted behavior](13-CONTEXT.md) (calendar and editing choices) and [interface](13-UI-SPEC.md) (five surfaces and 30 states) guide the scope. The following evidence covers local feasibility and existing integrations.

## Calendar and editing

Represent each civil date in calculations as an integer day. Validate dates by parsing a strict year-month-day value and checking the calendar round trip. Format axis labels with the same fixed time basis. Only Today reads local calendar components. A bar spans the half-open interval from its start through the day after its inclusive end. Position, width, snapping and duration all share this representation. Use a bounded moving window of days to keep DOM cost independent of the distance between tasks. Pin the label column and keep scroll position local to the view.

Direct manipulation needs separate move, start and end hit targets, including at one day. Take a snapshot when a gesture starts. Pointer capture lets a user cross other rows. Recalculate every preview from the snapshot. A release submits once. Cancel, loss of capture, a stale chart or loss of authority must discard the preview. Keep the same field-based edit path available for keyboard and touch.

## Native integration and decision D13-S1

The [native object validator](../../../../server/boards/change-footprint.ts) (server ownership and object identity), [reservation layer](../../../../src/canvas/account/reservations.ts) (editing exclusion and history) and [diagram fields](../../../../src/diagrams/native-fields.ts) (typed optional properties) support an additive native object. The [template serializer](../../../../src/templates/capture.ts) (portable fields) and [server validator](../../../../server/templates/repository.ts) (strict allowlist) currently have no task property. A new saved chart representation must survive both and the [insertion path](../../../../src/templates/native.ts) (detached materialization and confirmed receipt).

Recommended storage is a single native widget with a versioned ordered task list. Each task has a stable identity scoped to its widget, a name, two approved calendar dates and a named bar color. Each insertion makes an independent copy. Keep viewport position, field drafts and drag previews out of saved content. Reuse existing permissions, board snapshots, backups, deletion, recovery and template lifetimes. Each change reserves the chart for its duration, so two people can work on separate charts but a conflicting change to the same chart must wait. Readers can still navigate. Verify that each action also checks for stale or revoked edits at commit.

An alternative stores each task as an independently reserved board object under the chart. This permits concurrent edits of distinct rows in one chart. Reordering, resizing the chart and template copying require parent links, remapping and a multi-object reservation. Changing between the two representations after release requires converting saved boards and reusable templates or maintaining two decoders. The approved calendar rules apply to both. This is a new durable decision. Require a choice before writing the board or template representation.

## Existing paths to reuse

Use a shared pure layout in the [shape renderer](../../../../src/canvas/classical-shapes.ts) (DOM, canvas and offscreen rendering) and interactive editor to avoid a second export implementation. Use [template definitions](../../../../src/templates/catalog.ts) (shared content digests) for a deterministic synthetic starter. Creating the same starter at two different local times must yield identical canonical data. Avoid adding an external dependency, separate service or database. Preserve existing protected access and receipt behavior.

## Validation Architecture

- Client and server typechecks passed before edits. The [capture tests](../../../../src/templates/capture.test.ts) (portable properties), [placement tests](../../../../src/templates/placement.test.ts) (empty space) and [catalog tests](../../../../src/diagrams/catalog.test.ts) (native examples) passed 67 cases. Server insertion, diagram content and footprint tests passed 25 cases after allowing local fixture listeners. The first sandboxed attempt denied the loopback listener in 19 cases.
- Native date fields passed nine cases in each of four time zones in Chromium and WebKit, including two daylight-saving transitions, leap day and invalid ranges. Firefox timed out at startup even with 45 seconds. These results concern native controls only.
- Test the implementation with calendar unit cases and browser interaction checks, then exercise the shared document, a second account, view-only access, stale updates, template round trips, export, history and a cold reopen. Prove applied changes using saved task values and rendered geometry. Retain failures and retries separately.

## Scope

The [phase requirements](../../v1-REQUIREMENTS.md#roadmap-compositions-and-gantt-widget) (manual tasks and portable timeline) exclude external scheduling services. Existing [project constraints](../../../PROJECT.md#constraints) (privacy, board authority and upstream continuity) apply to every stage.
