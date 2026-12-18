# Phase 11: Editable Mockups - Context

**Gathered:** 2026-11-15
**Status:** Ready for research and UI contract

<domain>
## Phase Boundary
Deliver DESIGN-01: editable mockup screens placed alongside supporting images and notes. Preserve prior scoped acceptance and deferred verification.
</domain>

<decisions>
## Implementation Decisions

### Creating screens — accepted
- Offer blank desktop, tablet and phone frames plus a small set of editable starter layouts.
- Use ordinary editable canvas objects; existing controls edit text, colors, sizes and arrangement.
- Include screen shells, navigation, panels, buttons, text inputs, labels and image placeholders. The expanded wireframe/icon catalog remains backlog 999.1.
- Provide one compact Mockups tool with Screens and Components sections, visual previews and search.

### Placement and editing — accepted
- Insert screens into empty visible space where possible, select the insertion, and remove the whole insertion with one Undo.
- Insert components into the selected mockup screen; otherwise allow placement directly on the canvas.
- Moving a screen carries its contents. Resizing changes its boundary while retaining component sizes and positions relative to the screen.
- Components are editable visual elements. Double-click edits text; existing controls manage styling and arrangement.

### Styling, reuse and collaboration — accepted
- Start with polished, colorful application designs. This explicitly replaces the proposed neutral wireframe default after the user reviewed a side-by-side concept comparison.
- Resize components independently; preserve editable text and formatting. Layout is manually arranged.
- Save screens or selected components through the existing Templates tool; inserted copies remain independently editable.
- Apply existing permissions, collaboration, comments, saving and recovery behavior. Reference images and notes remain independently movable alongside mockups.

### Implementation discretion
Choose exact synthetic starter content, dimensions, palette tokens and implementation details consistent with these accepted behaviors. The UI contract remains a separate review gate.
</decisions>

<code_context>
## Existing Code Insights
### Reusable Assets
- `src/templates/types.ts`: native object envelope supports shapes, text, groups, frames and images.
- `src/templates/native.ts`: native materialization remaps identities and resolves frame children; existing insertion has authority and uncertain-operation checks.
- `src/templates/placement.ts`: empty-space placement and crowded-viewport fallback.
- `src/canvas/TemplateTool.tsx`: compact toolbar entry with fullscreen portal and focus handling.
### Established Patterns
Keep canvas content in native objects, reuse existing permission/recovery boundaries and avoid introducing separate persistence for visual mockups.
### Integration Points
Canvas drawing toolbar, native frame relationships, template capture/materialization, comments, export and collaboration.
</code_context>

<specifics>
## Specific Ideas
The selected visual direction uses color, clear hierarchy and finished-looking application components. The comparison image is conceptual and does not establish exact pixel requirements. Use synthetic content and existing Dali visual conventions for the surrounding tool UI.
</specifics>

<deferred>
## Deferred Ideas
- Expanded wireframe shapes and icon catalog remains 999.1.
- Interactive prototype navigation and automatic responsive layout were alternatives, not selected for this phase.
- Existing accepted browser/runtime deferrals remain unchanged.
</deferred>
