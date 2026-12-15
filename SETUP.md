<!-- generated-by: gsd-doc-writer -->
# Dalí setup

This document describes how to run Dalí for local development and how to prepare a private-cloud deployment. The repository includes a local synthetic identity provider and Kubernetes deployment manifests. A production identity provider, storage platform, network, certificates, and secrets must be supplied and validated by the operator.

## Local development

### Prerequisites

- Node.js and npm. The package lockfile is installed with `npm ci`; the currently inherited `@blocksuite/icons` package declares support for Node.js `>=18.19.0 <23.0.0`. The README records the toolchain used for local checks and the upstream Node engine warning.
- A browser for the application.

### Install and start

From the repository root:

```sh
./scripts/install.sh
./scripts/start.sh
```

Alternatively, use the npm scripts:

```sh
npm run install:local
npm run start:local
```

Open `http://127.0.0.1:5173` after the terminal reports **Dali local development ready**. Choose a synthetic account on the explicitly labeled synthetic sign-in page. To stop all services together, run `./scripts/stop.sh` or `npm run stop:local`.

The local launcher starts the Vite UI, application API, and synthetic OIDC provider on loopback. Defaults are UI port `5173`, API port `5174`, and identity provider port `5175`. The launcher stores its SQLite account-board data, generated session secret, PID, and log in the ignored `.gsd/local-dev/` runtime directory. Normal restarts preserve local account boards and valid sessions. Browser-local legacy boards and images are stored separately in browser IndexedDB; clearing browser site data removes that browser-local work. Back up the local runtime directory while the services are stopped if you need to retain its account-board data.

Optional local port and state settings:

| Setting | Purpose |
| --- | --- |
| `DALI_DEV_UI_PORT` or `./scripts/start.sh <port>` | Select the loopback UI port. |
| `DALI_DEV_API_PORT` | Select the loopback API port. |
| `DALI_DEV_OIDC_PORT` | Select the loopback synthetic OIDC port. |
| `DALI_DEV_STATE_DIR` | Keep development runtime state in a separate local directory. |

Ports must be available. The launcher refuses `NODE_ENV=production`; synthetic authentication is a development-only flow. For frontend work against a separately configured backend, see the proxy example in [README.md](README.md).

## Private-cloud deployment

The repository's deployment target is a Kubernetes package with a single application writer and a separate web container. It includes a base Kustomize package and a synthetic example ingress overlay. Start with [docs/deployment.md](docs/deployment.md) (Kubernetes topology, network controls, image builds, smoke gates, and release procedure) and [docs/access-acceptance.md](docs/access-acceptance.md) (external OIDC and board-access acceptance).

To build and exercise the example images and render the Kubernetes packages:

```sh
docker build --target app -t dali-app:release .
docker build --target web -t dali-web:release .
node scripts/production-smoke.mjs --app-image dali-app:release --web-image dali-web:release
node scripts/deployment-smoke.mjs --self-test
node scripts/deployment-smoke.mjs --check-manifests
kubectl kustomize deploy/kubernetes/base
kubectl kustomize deploy/kubernetes/overlays/example
```

The image smoke requires a running Docker daemon and OpenSSL. The manifest checks validate repository examples; the rendered example still contains synthetic values and is not a production-ready deployment. Follow the deployment guide to build a private overlay, provision storage, secrets, ingress and network access, and run the explicitly selected disposable-cluster smoke before exposing a service.

At a high level, an operator should:

1. Build and smoke-check the app and web container images using the commands in `docs/deployment.md`, then pin the resulting images by immutable digest in the private deployment configuration.
2. Provision a Kubernetes cluster, ingress, supported persistent storage, DNS and network policy enforcement suitable for the documented single-writer topology. The example manifests are templates and require an operator-owned overlay for the actual environment.
3. Configure a confidential OIDC client for the private application origin and exact `/auth/callback` route. Set the trusted issuer, internal-membership claim and permitted member policy through operator-managed configuration.
4. Supply identity credentials, session secret, TLS material, database and backup storage configuration through the platform's protected configuration and secret mechanisms. Keep these values, private fixtures, kubeconfig files, certificates, and runtime evidence outside this repository.
5. Verify storage ownership, SQLite locking and flush behavior, independent backup failure domain, ingress restrictions, network policy enforcement, identity-provider behavior and restore procedure in the selected environment.
6. Run the deployment smoke gate against an explicitly disposable cluster and synthetic signed identity provider. Actual-provider acceptance and real environment verification are operator responsibilities; the repository does not claim those checks have passed.

The service expects a same-origin HTTPS deployment. Its public web service fronts the app's loopback listener and proxies authentication, API, and health routes. Keep the app service private, run a single writer against its SQLite database and WAL/SHM files, and provide separately provisioned backup storage. The Kubernetes package and runbook specify the file ownership, fencing, TLS, proxy and network requirements in detail.

### Production configuration interface

The application exposes generic configuration through environment variables, including `DALI_ORIGIN`, `DALI_DATABASE_PATH`, `DALI_SESSION_SECRET`, `DALI_OIDC_ISSUER`, `DALI_OIDC_CLIENT_ID`, `DALI_OIDC_CLIENT_SECRET`, `DALI_OIDC_CALLBACK_URL`, and membership policy settings. The deployment runbook lists the complete interface and validation requirements. Supply secrets through the cloud platform's secret manager; never put secret values, real identity details, production hostnames, tenant identifiers, or operator deployment settings in public files.

The local synthetic sign-in flow exercises the app's OIDC and permission path with development fixtures. It does not configure or prove compatibility with an operator's external identity provider. The actual-provider status in [docs/access-acceptance.md](docs/access-acceptance.md) is recorded as not run / human needed; complete that acceptance before admitting real users.

### Optional hosted MCP access

The operator may register public OAuth clients with `DALI_MCP_CLIENTS_JSON`. Supply an array of objects with a unique `id`, a recognizable `name` and one exact HTTPS `redirect` URI. Leave it unset to keep the connector unavailable. Use an operator-controlled registration and allow only trusted callback destinations.

Synthetic registration example

```json
[{"id":"studio","name":"Sketch partner","redirect":"https://agent.example.org/return"}]
```

Expose the same public HTTPS origin for the app, `/api/mcp`, `/auth/mcp/authorize`, `/auth/mcp/token`, `/.well-known/oauth-authorization-server` and `/.well-known/oauth-protected-resource/api/mcp`. Preserve the anti-framing and no-referrer headers. Keep credentials, consent tickets and callback queries out of logs. This integration uses the same single-process authority as live reservations. Restart clears board opt-ins, tokens, waiting requests and undo buffers. The ordinary document save and backup rules cover the edits.

The client needs the [Model Context Protocol HTTP profile](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) (Streamable HTTP with JSON replies) and [authorization flow](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization) (pre-registration and resource binding). Use the authorization-code flow with S256 PKCE, a fresh state, the exact server URL as resource in both steps and the `canvas.edit` scope. An access token belongs to one active session and one board. Reconnect after expiry. Server-to-server clients send the bearer token on each request.

Call `read_canvas` for the current revision. For `edit_canvas` and `request_deletion`, provide that revision and a unique operation ID. Replay the identical operation after a lost reply. A changed baseline requires a new read and a fresh decision. Tool schemas describe batch inputs. Deletion is limited to supported surface objects and their connections. Use Dalí for frame membership and complex structural changes.

## Troubleshooting

- **A local port is already in use:** stop the process using it or choose available UI, API, and OIDC ports. The local launcher fails explicitly when a requested port is occupied.
- **The app reports sign-in unavailable locally:** confirm the local UI, API, and synthetic identity services reached the ready state; stop the combined launcher and start it again.
- **A production pod does not become ready:** check the configured HTTPS origin and callback, issuer reachability, secret configuration, mounted volume ownership, and the actual web-to-app proxy path. Follow the smoke gates in `docs/deployment.md` before exposing the service.
- **A board write is blocked by a backup warning:** investigate backup freshness and storage health in the operator environment. The service uses backup health as a gate for durable writes; use the operations runbook for diagnosis and recovery.

## Related documentation

- [README.md](README.md) — quick start and development verification commands.
- [docs/TECH_STACK.md](docs/TECH_STACK.md) — application technology stack.
- [docs/COLLABORATION.md](docs/COLLABORATION.md) — collaboration recommendations.
- [docs/deployment.md](docs/deployment.md) — private-cloud manifests and release operations.
- [docs/operations.md](docs/operations.md) — storage, backup, and recovery operations.
- [USER_GUIDE.md](USER_GUIDE.md) — account and canvas use.
