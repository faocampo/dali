# Technical diagram implementation research

The native template envelope already represents shapes, text, frames, groups and attached connectors. Template insertion remaps object identities and connector endpoints and uses the board’s existing persistence and uncertainty handling. The mockup frame extension demonstrates durable typed native properties. Use these facilities for editable diagram symbols and examples. Keep family, role and structural membership portable when copying native objects. The canvas reservation layer supplies the existing access and concurrency checks for editing. No new account-level collection is required.

Review the [UI contract](12-UI-SPEC.md) (approved surfaces and states), [native materialization](../../../../src/templates/native.ts) (board insertion and reference remapping), [template capture](../../../../src/templates/capture.ts) (portable native properties) and [reservations](../../../../src/canvas/account/reservations.ts) (board mutation admission).
