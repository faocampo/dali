---
phase: 12-technical-diagram-palettes
plan: "02"
requirements: [DIAG-02]
---
# Native diagram editing

Participants carry their lifelines when moved. The sequence editor preserves vertical message order and lets users add, rename and remove conditional sections. Moving a lane carries its activities. Removing a populated lane requires an explicit destination or a choice to keep the activities on the canvas.

Pointer handles and named endpoint selectors use the same editing operations. Each compound edit checks its affected objects before committing and participates in personal history. Connector label bounds are calculated locally during native document hydration and rendering. The editable label and its endpoint references remain part of the saved object.

The [operation tests](../../../../src/diagrams/edit-plan.test.ts) (identity, stale edits and compound changes) and [browser gestures](../../../../tests/diagram-gestures.spec.ts) (movement, reattachment, Undo and lost acknowledgements) exercise these paths. See the [verification report](12-VERIFICATION.md) for observed results.
