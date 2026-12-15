# Phase 14 — AI agent canvas editing through MCP

<domain>
## Phase Boundary

An invited agent helps one participant draw and revise an editable board. This is the promoted post-initial release scope. Sharing changes, board deletion and integrations with external issue trackers remain outside the tool surface.
</domain>

<decisions>
## Implementation Decisions

### Approved by the user on 2026-12-15
- Serve a hosted MCP endpoint with browser sign-in and explicit OAuth consent for remote clients. **Reversibility:** costly. Client integrations depend on discovery and authentication.
- Owners enable agents for a board. Owners and editors separately delegate their own current access there. Show identity and allow revocation. **Reversibility:** costly. Authority must follow the person who consented.
- Share editable text, structure, geometry and styling. Exclude image bytes, comments, ballots, membership and private templates. **Reversibility:** one-way. External reads cannot be recalled.
- Allow direct undoable creation and editing of canvas objects, diagrams and mind maps. Require preview and human approval in Dali to delete. **Reversibility:** costly. This is the boundary for unattended edits.

### Decided autonomously
- [Admission] Q: "Which collaboration rules apply?" → Selected: "Reuse existing permissions and reservations, reject stale or conflicting edits." This keeps one authority.
- [Testing] Q: "How to demonstrate consent?" → Selected: "Use synthetic clients and accounts and test the browser plus HTTP boundary."

### Agent discretion
Choose internal module boundaries, bounded input schemas and the placement of controls within existing Dali patterns.
</decisions>

<code_context>
## Existing Code Insights
### Reusable Assets
Board grants, the session store, native document validation and live reservations.
### Established Patterns
Recheck access at commit, keep operation identities on retry and expose actionable recovery.
### Integration Points
Register endpoints beside board routes and show delegation in the signed-in board UI.
</code_context>

<specifics>
## Specific Ideas
Keep collaboration visible and the canvas editable after an agent disconnects. The board owner can withdraw delegation for everyone.
</specifics>

<deferred>
## Deferred Ideas
Local connectors, image access and agent administration of sharing or deletion of entire boards are outside this phase.
</deferred>
