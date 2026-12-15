---
phase: 14-ai-agent-canvas-editing-through-an-mcp-server
verified: 2026-12-15
status: passed
requirements: [MCP-01, MCP-02, MCP-03, MCP-04, MCP-05]
score: 5/5 within local scope
covered_files: [".planning/phases/14-ai-agent-canvas-editing-through-an-mcp-server/14-01-PLAN.md",".planning/phases/14-ai-agent-canvas-editing-through-an-mcp-server/14-01-SUMMARY.md",".planning/phases/14-ai-agent-canvas-editing-through-an-mcp-server/14-02-PLAN.md",".planning/phases/14-ai-agent-canvas-editing-through-an-mcp-server/14-02-SUMMARY.md",".planning/phases/14-ai-agent-canvas-editing-through-an-mcp-server/14-03-PLAN.md",".planning/phases/14-ai-agent-canvas-editing-through-an-mcp-server/14-03-SUMMARY.md","deploy/nginx.conf","server/app.ts","server/auth/oidc.ts","server/boards/documents.ts","server/boards/routes.ts","server/mcp/canvas.ts","server/mcp/edits.ts","server/mcp/routes.test.ts","server/mcp/routes.ts","src/App.tsx","src/agents/Agents.tsx","src/agents/agents.css","src/header/AccountMenu.tsx","src/header/Header.tsx","tests/access-fixtures.ts","tests/agents.spec.ts","tests/follow-me-fixtures.ts","vite.config.ts"]
covered_digest: "v4:sha256:de979ac3705ed8b82ca08dea27761e8c4c019e587875d2eba83bfb9f62260728"
behavior_unverified: 0
---
# Phase 14 verification

The three implementation commits are `7a2764b`, `6441e4d` and `dfbf003`. The [approved scope](14-CONTEXT.md) (delegation and allowed edits), [validation](14-VALIDATION.md) (cases and totals), [security audit](14-SECURITY.md) (three mitigations), [code review](14-REVIEW.md) (18 implementation and test files) and [UI review](14-UI-REVIEW.md) (rendered consent and deletion controls) describe the evidence.

| Requirement | Evidence |
|---|---|
| MCP-01 | Agent created a native flow and topic tree. The saved board reopened with attached links. Another person edited the decision and a viewer received the revision. |
| MCP-02 | Discovery and browser return survived synthetic sign-in. Tests denied wrong redirects, resource, code verifier and code replay. |
| MCP-03 | Owner controls, individual editor consent, attribution, per-session access, role loss, read filtering and revocation exercised by HTTP and browser tests. |
| MCP-04 | Reserved objects, stale revisions and fenced storage rejected writes. A repeated operation returned its original result. Undo restored content. |
| MCP-05 | A pending deletion left the board unchanged. The exact connected objects required human consent. Stale, declined and cross-account approvals were blocked. |

## Reproduction and limits

Run `npm run typecheck`, `npm run typecheck:server`, `npm test`, `npm run test:server` and `npm run build`. Run `npm run test:browser -- tests/agents.spec.ts tests/access-boundaries.spec.ts tests/gantt.spec.ts tests/gantt-editor.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1`. The local runs split the two matrices across distinct ports with the built assets. They used the existing isolated Firefox 162 executable. Local tests include two previously uncommitted application-asset tests. The working checkout also contains earlier independent collaboration work. No clean-checkout equivalence is claimed.

The integration uses pre-registered clients, an hour maximum and in-memory grants and review state. Last-batch Undo requires an unchanged revision. Nested structural edits outside the tool schema remain available in the app. Actual remote client interoperability, deployed infrastructure and physical input remain outside the test environment.
