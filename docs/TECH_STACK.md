<!-- generated-by: gsd-doc-writer -->
# Dali technology stack

Dali combines a browser-based infinite canvas with an authenticated application service. The browser provides canvas editing and board workflows; the service manages identity sessions, board permissions, durable documents and recovery. The stack and package versions below are taken from the repository's `package.json` and source configuration.

## Browser application

| Area | Technology | Role in Dali |
|---|---|---|
| Language | TypeScript `^5.6.3` | Types for the browser application and server. |
| UI | React `^18.3.1` | Application shell, board library, dialogs and canvas controls. |
| Canvas editor | BlockSuite / AFFiNE packages 0.22.4 | Edgeless canvas, blocks, selection and editor integration. |
| Reactive state | RxJS 7.8.2 and Preact Signals Core `^1.14.4` | Reactive state and editor integration. |
| Build and local UI server | Vite 7.3.6 with the React and vanilla-extract plugins | Development server and production browser bundle. |
| Image and document export | `pdf-lib` `^1.17.1` plus browser canvas/image APIs | Export support and related document handling. |

The application entry is [`src/main.tsx`](../src/main.tsx), with top-level UI composition in [`src/App.tsx`](../src/App.tsx). Canvas behavior is primarily in [`src/canvas/`](../src/canvas/) and board-library behavior in [`src/boards/`](../src/boards/).

## Application service

| Area | Technology | Role in Dali |
|---|---|---|
| HTTP service | Fastify 5.12.5 | Serves authentication and board APIs. |
| Sign-in | `openid-client` 6.8.8 and OpenID Connect (OIDC) | Connects to an operator-configured identity provider. |
| Browser sessions | `@fastify/cookie` 11.1.2 and `@fastify/session` 11.1.3 | Cookie-backed application sessions. |
| Durable storage | SQLite through `better-sqlite3` 13.0.3 | Stores accounts, board metadata, access grants, documents and recovery state. |
| Collaborative document format | Yjs 13.6.31 and `y-protocols` 1.0.7 | Represents and applies shared document updates. |
| Runtime | Node.js with native `better-sqlite3` | Runs the API and production service. |

Server startup, configuration validation and route registration are in [`server/app.ts`](../server/app.ts). Authentication lives in [`server/auth/`](../server/auth/), board and live collaboration routes in [`server/boards/`](../server/boards/), and database/recovery code in [`server/storage/`](../server/storage/).

## Persistence and collaboration model

Account boards are stored by the application service rather than depending on a browser's local board cache. The browser uses Yjs documents for canvas content and sends authenticated requests to the board service. The service persists document updates in SQLite, checks board permissions, and includes a presence and live polling path. Local-browser boards and image data remain separately managed through IndexedDB until copied into an account board.

The live collaboration implementation and its acceptance are still evolving. The [roadmap](../.planning/milestones/v1-ROADMAP.md) (human-readable delivery status and planned work) tracks the remaining collaborative-editing validation; in particular, the 20-participant check is a target to validate, not a published capacity claim.

## Build and verification tools

- Vite builds the browser bundle; TypeScript checks browser and server source.
- Vitest runs client and server unit suites.
- Playwright runs browser, access and end-to-end scenarios.
- Docker packages production app and web targets. The repository includes a single-writer Kubernetes base and an example TLS overlay; see [deployment documentation](deployment.md) (container and Kubernetes deployment guidance).

Common commands are documented in the [README](../README.md) (project overview and local quick start), [SETUP](../SETUP.md) (local and private-cloud setup), and [USER_GUIDE](../USER_GUIDE.md) (end-user board workflows).

## Further reading

- [Collaboration recommendations](COLLABORATION.md) (ways for contributors and users to collaborate, with current feature boundaries).
- [Deployment](deployment.md) (Kubernetes topology, configuration and operational checks).
- [Operations](operations.md) (backup, restore and service operation details).
- [Recovery acceptance](recovery-acceptance.md) (recorded recovery scope and outstanding qualifications).
