---
phase: 17-shape-shadow-controls
plan: "01"
requirements-completed: [SHD-01, SHD-02]
completed: 2026-12-17
---
# Shape shadow controls

Select an unlocked shape and open **Shadow** in the shape toolbar. The [editor](../../../../src/canvas/ShapeShadowDialog.tsx) (local preview and guarded changes) starts with a lower-right shadow. Angle runs clockwise from the right. Distance adjusts the offset independently of blur. Escape and Cancel discard the draft. Apply and Remove each use a single history transaction.

A live editing test found that opening the native toolbar action briefly reserved the selected object. The [reservation handler](../../../../src/canvas/account/reservations.ts) (native action routing) now lets the preview open locally. Writes acquire access and recheck the selection, lock state and original shadow before saving.

The [shape renderer](../../../../src/canvas/classical-shapes.ts) (silhouette and text layers) casts the filled shape once to avoid an interior shadow from the outline. The [export planner](../../../../src/canvas/presentation-export.ts) (visual bounds) includes the offset and blur. Existing native shape data carries the shadow across saves.

See [verification](17-VERIFICATION.md) (checks, results and limits).
