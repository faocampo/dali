# Studio visual review

The user chose a more expressive, colorful studio. The [design guide](../../../../DESIGN.md) (brand, typography, control states and responsive sizes) describes the implementation in `ff907ed`. The [studio test](../../../../tests/studio.spec.ts) (three template-created boards and a fitted canvas) produces four local previews per engine with synthetic data.

| Area | Finding |
| --- | --- |
| Hierarchy | Larger previews separate the board content from ownership and actions. The editor keeps the familiar eye logo and warm paper. |
| Color | Periwinkle frames the header. Violet marks primary actions. A dark outline and lime fill distinguish the selected tool from keyboard focus. |
| Typography | Poppins is bundled for headings and prominent actions. Dense editor controls keep Inter. Board text retains its original sizes and colors. |
| Copy | The compact Import and Create from template controls keep their accessible names and tooltips. |
| Layout | The 320px library header stays on one row. At 1280 × 800 the tool rail fits without scrolling. At 390 × 844 an explicit Fit leaves a gap between the leftmost board object and the rail. |
| Interaction | Enter opens Templates, Escape returns focus and creating a board focuses the canvas. Explicit Fit relinquishes Follow before moving the camera. |

The first phone preview placed content under the tool rail. Explicit Fit now measures both floating tool groups. The corrected 390px preview shows the complete board at 22% zoom. Reading individual card text at that size requires zooming in. The desktop preview at 100% shows the zoom strip just grazing the bottom of a card, clear of its text.

The desktop and phone library and editor captures were inspected in Chromium and shown to the user for review. Local browser emulation covers layout and keyboard interaction. Physical touch, screen-reader speech and native zoom remain outside the scope of these checks.

Firefox and WebKit phone captures also showed the single-row library header and the fitted board clear of the left rail. At 320 × 568 the rail scrolls. In all three browsers the keyboard focus outline and Layers tooltip appeared above the zoom strip, with the last tool fully visible.

**Initial review status** — The [acceptance record](15-UAT.md) (one pending visual decision) tracks the user's review under [15-02](15-02-PLAN.md) (visual checkpoint before imports).

**Final decision** — Approved on December 17 after the [studio refinements](15-02-SUMMARY.md) (Lilac Haze and five usability fixes). Firefox startup is tracked in 999.24.
