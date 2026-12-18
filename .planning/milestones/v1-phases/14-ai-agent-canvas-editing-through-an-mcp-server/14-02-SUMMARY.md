---
phase: 14-ai-agent-canvas-editing-through-an-mcp-server
plan: "02"
requirements-completed: [MCP-04, MCP-05]
---
# Native changes, review and recovery

The editor generates one native transaction per batch. It validates the full candidate, acquires dependent reservations and passes through the existing document transaction with a distinct agent tab. The delegator can undo the latest batch at its exact revision. The connected session must approve the specific deletion request. A collaborator changing the board invalidates its preview.

The first expanded run failed the four new write cases before implementation. Both type checks then passed along with 67 local cases covering MCP, collaboration and mind-map concurrency. T-14-02 exercises reservation contention, delayed revocation, backup fencing, atomic rejection, approval, decline, stale revisions and operation replay. Browser display remains in plan 03.
