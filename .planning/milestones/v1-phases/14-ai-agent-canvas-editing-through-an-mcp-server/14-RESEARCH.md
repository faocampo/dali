# Phase 14 research · 2026-12-15

## Authorization and tool boundary

Use a hosted, stateless Streamable HTTP endpoint at `/api/mcp` with a pinned 2025-11-25 negotiation profile. Return JSON for requests, accept initialized notifications, and decline server streams. Restrict the first integration to operator-registered public clients with an exact HTTPS callback. No client-supplied URL fetches. Use discovery documents, request-specific S256 proof keys, resource and client binding, one-use codes and opaque short-lived bearer tokens. Keep the identity provider session on the browser side. Client names must come from registration. The person selects an enabled writable board in Dali after sign-in. Never infer consent from an authorization URL.

Sources include the Model Context Protocol [authorization specification](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization) (registration and resource binding), [HTTP transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) (requests and origin validation), [lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) (version negotiation), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) (schema and results) and IETF [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700.html) (OAuth security practices).

## Admission and retention

Board permissions and effective system roles come from [routes](../../../../server/boards/routes.ts) (account capability checks). Re-evaluate on every read and write, bind to the approving session and recovery epoch. Use bounded in-process consent, board opt-in, recent operations and short-lived review state alongside [reservations](../../../../server/boards/reservations.ts) (single-process live broker). Restart closes access. This enables immediate revocation without putting credentials in backups. Reuse existing board updates, revision, account and distinct tab provenance. Never trust agent-provided native updates. Reuse [document admission](../../../../server/boards/documents.ts) (receipt, voting and durability transaction) and [footprint](../../../../server/boards/change-footprint.ts) (dependent objects and native tree constraints). Require exact baseline revision, including on approval and undo. Cross-restart replay of a committed mutation has a stale baseline. Keep inverse changes for the user, never offer deletion through an unreviewed undo tool.

## Native content

The surface stores a boxed native map. Build with [workshop objects](../../../../src/templates/workshop-canvas.ts) (text, shapes and connectors), [diagram catalog](../../../../src/diagrams/catalog.ts) (roles and ports) and native topic parent records. Generate a reversible update using [Yjs](https://github.com/yjs/yjs/blob/main/README.md) (transaction updates and undo). Project only safe fields from the visible objects. Board grants, identity, blobs, hidden document metadata, private templates and facilitation data stay server-side. Reject unsupported structures on mutation.

## Validation Architecture

Use isolated OIDC and an exact synthetic callback. Exercise HTTP consent, discovery, denial, token misuse, sanitized reads, native updates, conflict, replay and recovery. Exercise the production header, consent and review flows on the browser matrix. An operator-specific integration and production deployment remain outside local evidence.
