---
phase: 14-ai-agent-canvas-editing-through-an-mcp-server
reviewed: 2026-12-15
depth: standard
files_reviewed: 18
files_reviewed_list:
  - server/app.ts
  - server/auth/oidc.ts
  - server/boards/routes.ts
  - server/boards/documents.ts
  - server/mcp/canvas.ts
  - server/mcp/edits.ts
  - server/mcp/routes.ts
  - server/mcp/routes.test.ts
  - src/App.tsx
  - src/header/Header.tsx
  - src/header/AccountMenu.tsx
  - src/agents/Agents.tsx
  - src/agents/agents.css
  - tests/agents.spec.ts
  - tests/follow-me-fixtures.ts
  - tests/access-fixtures.ts
  - deploy/nginx.conf
  - vite.config.ts
findings:
  critical: 0
  warning: 0
  info: 0
  total: 0
status: clean
---
# Code review

Reviewed registration through consent, session and grant checks, projection, native updates, conflict handling, cleanup and user controls. Checked the document transaction against the original browser path. Both callers still authorize synchronously at commit and require an active writer. The delegated path supplies its own session, board and recovery binding. A browser action rechecks the original delegation after a delayed request.

Visual review found technical endpoint IDs and excessive scrolling. The revision uses current labels and prioritizes approval controls. Automated browser tests confirm both names after another user changes a label. No unresolved review finding in the tested scope.

## Limits

The integration intentionally supports operator-registered clients on a single process and last-batch undo on an unchanged revision. The automated evidence uses a synthetic client. No production assurance is inferred.
