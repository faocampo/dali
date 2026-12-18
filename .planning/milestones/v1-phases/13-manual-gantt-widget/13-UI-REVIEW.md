# Phase 13 — UI review

Reviewed 2026-12-15 against the [Gantt UI contract](13-UI-SPEC.md) (five surfaces and 30 state checks). The review uses synthetic local browser renders, editor measurements, native board tests and source inspection. The optional interaction recording feature was off. Browser screenshots and test logs remain outside the repository.

## Pillar scores

| Pillar | Score | Evidence |
| --- | --- | --- |
| Copywriting | 4/4 | Empty, invalid, pending and conflict states name the next action. Invalid dates now have an explanation next to the relevant field. |
| Visuals | 4/4 | The compact view and editor use distinct colored bars and show the one-day label beside the bar. The close icon remains beside the title on narrow boards. |
| Color | 4/4 | The five bar fills provide contrast ratios from 5.65 to 6.94 against white. Names and dates remain available independently of color. |
| Typography | 3/4 | The heading uses 20px and the inputs use 14px. Several secondary labels use 13px where the contract specifies 12px metadata. |
| Spacing | 4/4 | The form retains 44px controls. At 320px the full header takes two rows and leaves 52px more height available than before. |
| Experience design | 4/4 | Field focus and the correction stay together after a resize. The user can correct either date, cancel without saving, or navigate the schedule using the keyboard. |

**Overall score of 23/24.** The score reflects the reviewed surfaces and local browser conditions.

## Top three observations

1. **Resolved.** On a resize from 1280 × 800 to 640 × 400, the focused invalid date previously fell entirely outside the visible editor. The [field regression](../../../../tests/gantt-editor.spec.ts) (keyboard focus, error association and viewport intersection) now protects this flow.
2. **Resolved.** The full toolbar previously measured 165px at 320px wide and wrapped the close button away from the title at 420px. The [signed-in check](../../../../tests/gantt.spec.ts) (compact toolbar and saved task isolation) exercises both sizes.
3. **Minor typography difference.** The period count and duration use 13px secondary text. Calendar weekday labels use the specified 12px. Keeping dates legible at small sizes took precedence over reducing the secondary text by a pixel.

## Detailed findings

The [editor](../../../../src/gantt/GanttEditor.tsx) (task controls and field errors) and [styles](../../../../src/gantt/gantt.css) (form grid, sticky heading and focus rings) were measured at 1280 × 800, 640 × 400, 420 × 740, 375 × 667 and 320 × 480 in Chromium, WebKit and Firefox 162. The controlled editor fixture included New chart for the full header measurement. Across these 15 combinations the close control, focused date and correction were visible together. Horizontal overflow stayed inside the timeline. Separate authenticated tests used 420 × 480 and 320 × 480.

The [timeline](../../../../src/gantt/Timeline.tsx) (keyboard and pointer controls) exposes the name, dates and color through task buttons. The [compact renderer](../../../../src/gantt/render.ts) (board drawing and export) places short labels alongside the corresponding bar. Narrow rows abbreviate long names, with full values available in the form. The shared gallery tests exercise empty search, preview bounds and retry. No external registry, remote icon or font was added.

The smaller viewport exercises reflow. Physical touch, native screen-reader output and native browser zoom were outside the measurements. See the [verification report](13-VERIFICATION.md) (per-surface evidence and limitations).
