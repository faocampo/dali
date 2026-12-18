---
phase: 14-ai-agent-canvas-editing-through-an-mcp-server
plan: "03"
requires: [14-01, 14-02]
requirements-completed: [MCP-01, MCP-02, MCP-03, MCP-04, MCP-05]
completed: 2026-12-15
---
# Browser consent and collaborative review

Owners enable the integration from the account menu. A registered client opens browser consent. Each grant is visible with the client and authorizing person. The user can inspect, disconnect, review a deletion or undo the latest change from the header. The [user guide](../../../../USER_GUIDE.md#connect-an-editing-agent) (agent controls and limits) and [setup guide](../../../../SETUP.md#optional-hosted-mcp-access) (registration and transport) describe both sides.

The initial browser run stopped at the missing menu entry before implementation. Both Chromium journeys passed after integration. Visual inspection then found long endpoint identifiers in the deletion list. The revised review names the connected shapes and prioritizes the pending request. Tests now edit a remote decision via the native text editor, observe it on another participant's board and verify the revised endpoint name. The optional client registration in the shared synthetic fixture is used only by the new tests.

All 15 cases passed on the revised build across Chromium, Firefox and WebKit. This includes six agent journeys and nine existing authorization cases. The consent callback used a synthetic intercepted HTTPS destination. No live third-party or production identity service was involved.
