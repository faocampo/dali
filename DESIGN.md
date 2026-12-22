# Dalí design system

Dalí is a collaborative canvas. Its interface prioritizes editing space, precise controls, readable state, and predictable actions. The existing eye logo supplies the visual identity.

## Source and palette

The [Dalí eye](imgs/png/dali-app-icon-master.svg) (brand artwork) anchors the library, editor and browser tab. The [studio theme](src/styles/studio-theme.ts) (Astryx Y2K extension) uses Lilac Haze with lilac headers, plum text and a soft rose account avatar. Lavender identifies the current tool or board filter. Violet identifies primary actions and keyboard focus.

| Role | Color | Use |
|---|---|---|
| Logo plum | `#171126` | Original artwork |
| Logo violet | `#7248FF` | Source accent |
| Studio ink | `#291E3B` | Text, tools and outlines |
| Lilac | `#E6DCFB` | Library header |
| Lavender | `#CBB4FA` | Active library filter |
| Rose | `#F1CBEA` | Account avatar and library mark |
| Action violet | `#693BB8` | Primary actions and focus |
| Violet hover | `#5530CA` | Primary action hover |
| Violet ink / tint | `#50258D` / `#EEE4FF` | Selected controls and roles |
| Logo pink | `#FF4FB8` | Brand artwork, decorative identity |
| Logo gold | `#FFB74B` | Brand artwork, decorative identity |
| Muted plum | `#615470` | Secondary labels and descriptions |
| Workspace | `#F9F7FD` | Library background |
| Surface / subtle | `#FFFFFF` / `#F3EEFB` | Panels, menus, subordinate areas |
| Divider / field border | `#DDD3EB` / `#89799E` | Group separation / input boundaries |
| Success | `#34704C` | Saved and completed states |
| Warning | `#865900` | Caution, on `#FFF4DA` |
| Danger | `#B12D52` | Errors and destructive actions, on `#FFF0F4` |

Bright pink and gold remain in the logo artwork. Meaningful controls use contrast-tested violet and plum. Status colors keep their semantic meaning. The drawing surface uses near-white paper with fine dots or a square grid. A blank background is also available. Saved objects retain their document colors.

## Implementation

- [Theme registry](src/astryx-themes.ts) (CLI-generated theme and local font imports) supplies the base theme. Apply customizations in the studio extension. The [application root](src/main.tsx) (reset, base styles and light-mode theme provider) includes portals in the same palette.
- [Semantic tokens](src/styles/tokens.css) (application variables and native BlockSuite aliases) map the theme to existing controls. Keep fallback values for isolated tools.
- [Shared controls](src/styles/controls.css) define low-specificity application primitives, focus, browser selection, input defaults, and disabled states.
- [Component styles](src/index.css) define layout and surface-specific composition.
- [Canvas surfaces](src/styles/canvas.css) (editor layout, elevation and control states) share a compact radius, soft shadow and consistent edge insets. [Drawing colors](src/canvas/drawing-colors.ts) (document swatches) supply stable values for new notes and shape fills.
- [Menu icons](src/header/MenuIcon.tsx) provide consistent decorative SVGs. Actions retain visible text or accessible names.

Use semantic tokens in new UI. Keep application styling scoped to chrome rather than editable board content. Theme variables inherit into native editor shadow roots. Retain native control semantics and focus behavior.

## Typography and spacing

The studio uses bundled Poppins for library controls, headings and primary actions. Compact editing surfaces retain bundled Inter through the `Dali UI` family. Body text is 14px, compact controls 13px, metadata 12px, panel titles 16–20px, and library titles 30–44px. Body line height is 1.5. Page titles use -0.04em tracking. Measurements and save ages use tabular numbers where useful.

The spacing scale is 4, 8, 12, 16, 24, 32, and 48px. Related controls sit 8px apart; panel padding is 16–24px. Separate library sections by 24–32px. Pointer controls normally have a 44px target; canvas tools are 40px tall with a 32px minimum on shorter fine-pointer screens.

Control radius is 10px, floating surfaces and board cards 14px, dialogs 16px. Floating menus and dialogs use plum-tinted offset shadows. Persistent cards use a border; elevation identifies overlays. Circles identify avatars and connector handles.

## Surface patterns

- **Library:** App icon at left. Import, Create from template and account at right. The creation form sits beside the heading on wide screens. The selected filter has lavender fill, an outline and a pressed state. Cards contain a preview, title, edit date, quiet access metadata, and one actions menu.
- **Editor** — Float the symbol, menu, board title and save status at the upper left. Group collaboration, sharing and account controls on the right. Continue the canvas grid behind both groups.
- **Toolbars** — Keep selection, panning, drawing, images, notes and layers on the left. Center Templates, Diagrams, Mockups, Gantt and Mind maps along the bottom. Put history and the grid switch at the lower left, with zoom at the lower right. Keep the space between bars available for drawing.
- **Shape editing** — Use blue selection handles and a horizontal formatting bar. For a single editable shape, the sliders icon opens a floating panel with twelve fills, opacity, outline style and weight. Escape returns focus to the trigger.
- **Narrow shape controls** — At 32rem or below, replace the formatting bar with one expandable section at a time. Tap Fill, Opacity or Outline again to fold the section. Keep the selected shape draggable and move the panel to the opposite edge as the shape crosses the board.
- **Save feedback** — Show “Saving…” during an ordinary write, including edits made while a previous confirmation is in flight. Show “Saved” after the server confirms all current changes. Reserve recovery feedback for retries and restored work.
- **Menus:** 18px icon column, text, optional trailing shortcut/state. Group related actions with a subtle divider. Selected categories use violet tint and ink.
- **Dialogs:** consistent title/action alignment, scrollable body, persistent footer where needed. Destructive actions are explicitly labeled and use danger ink.
- **Inspectors and palettes** — Use white floating surfaces, compact fields and soft dividers. Violet fill marks the active tool. A pale lilac tint marks expanded categories.
- **Canvas feedback:** dimensions and distances appear during moving and resizing, including arrow-key movement, when enabled in View. Formatting menus stay above canvas guides. Enabled native icons use plum ink; thickness combines a live numeric stepper with a line sample.
- **Object placement:** automatic additions seek nearby free space within the visible canvas, clear of the tool rail and viewport controls. When space is full, new objects stay visible on the front layer. Drawing and dropping use the user's chosen coordinates.
- **Object menus:** native More actions appear once, with topic properties directly available for mind maps. Right-click and Shift+F10 retain the arrangement menu. “Frame selection” creates a frame around selected objects.
- **Recovery and feedback:** calm readable panel, explicit problem and recovery action. Canvas errors appear beside the toolbar without expanding it.

## Interaction and accessibility

Preserve click-to-edit titles, keyboard menu navigation, modal focus containment/return, permission-dependent actions, and disabled states. Use a 2px violet keyboard outline with 2px offset. Labels and placeholders target 4.5:1 contrast; input boundaries target 3:1. Main text and primary button labels exceed 4.5:1.

Menus enter with one 160ms vertical settling animation; reduced motion removes it. Default content remains visible. Scrollbars, carets, text selection, and native form accents use the shared palette. Color is accompanied by text, icon, or selection state.

## Responsive behavior

On narrow boards stack the insertion bar above history and zoom. The grid remains available under View when the shortcut cannot fit. Allow the drawing rail to scroll on short screens. Check 320px, 390px, 768px, and 1456px widths. Library header actions switch to labeled icons at 32rem or below. The library creation form stacks below the heading below 900px. Account names collapse to initials on narrow screens. Dialog bodies scroll while actions stay reachable. Share role controls stack into two columns on narrow screens. Menus remain inside the viewport. The canvas remains the primary workspace.
