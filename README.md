<!-- generated-by: gsd-doc-writer -->

# Dali

An open-source canvas for visual thinking and planning, built on [DJAI Open Canvas](https://github.com/DJAI-Academy/djai-open-canvas/tree/27f8bb97b10984e04e48d7650d954d0a7ecd212c).

Dali is a shared infinite canvas for product and engineering teams. Run a discovery workshop, sketch an interface, or trace a request across services on the same board.

![A Dali board showing an opportunity solution tree. The outcome of more first-time pickups branches into two customer needs, four possible solutions and two assumption tests.](imgs/png/opportunity-solution-tree.png)

*The built-in Opportunity solution tree uses editable shapes and arrows. This example follows two questions a customer might ask when picking up an order.*

## What you can do

| Work on a board | Capabilities |
| --- | --- |
| Draw and arrange | Pan and zoom, draw freehand, and add frames, sticky notes, formatted text, shapes and labeled connectors. Select, resize, group, align, duplicate and layer objects. |
| Style shapes | Select an unlocked shape and choose **Shadow** in its toolbar. Preview angle, distance, color, blur and transparency. **Apply** saves one undoable change, **Remove** clears the shadow, and Escape discards the preview. |
| Import a board | Choose **File → Import board** or **Import** in the library. A Dalí ZIP (up to 32 MB) restores editable content with its images. A PNG or JPEG export from Miro (up to 16 MB, 16 megapixels and 8192 pixels per side) becomes one movable reference image. Each import creates a private board. The original stays intact. |
| Work with images | Import reference images and screenshots. Crop them, adjust their appearance, or restore their source dimensions. Export the whole canvas, a frame or a selection as a PNG with scale and background controls. |
| Map ideas | Build hierarchical mind maps with child and sibling topics, collapse or expand a branch, and style its text and connections. The layout adapts as the map grows. |
| Run a workshop | Start from or insert an editable roadmap, Opportunity solution tree, Business Model Canvas, Double Diamond, sprint plan, 4Ls retrospective or another workshop template. Capture a selection or board as a private template, then rename, replace or reuse it. |
| Connect an agent | [Authorize an MCP client](USER_GUIDE.md#connect-an-editing-agent) (board access, editable flows, mind maps and human review of deletions). |
| Schedule work | Add a [Gantt chart](USER_GUIDE.md#schedule-work) (task dates and timeline controls) or start with the editable launch schedule. Move bars, resize either end and save a reusable copy. |
| Mock up an interface | Combine editable web and mobile controls inside desktop, tablet, phone and browser frames. Start from a worked screen such as registration or notification settings and change its labels, layout and controls. |
| Explain a technical system | Open **Diagrams** for product flows, sequence diagrams, swimlanes, C4 architecture, and UML. Build a class diagram, label and reconnect relationships, or edit a conditional section. Each swimlane has a title band. Select a lane and use **+** to add a row below it. Shapes placed into a lane travel with it. |
| Collaborate and facilitate | See participants and shared edits, follow a presenter or navigate independently, and attach comments to canvas objects. Run a shared timer or invite people to vote on selected cards with private ballots and ranked aggregate results. |
| Manage and recover work | Sign in using OIDC. Create, find, rename and duplicate boards, and grant Editor or Viewer access. Check save status, recover interrupted work, and import or export an editable board archive. PDF export and fullscreen presentation are also available. Operators can back up and restore boards and images. |

The [catalog](docs/workshop-and-mockup-catalog.md) lists the workshop frameworks, device frames and component examples. The [user guide](USER_GUIDE.md) covers board access, editing, sharing and export.

## Project status

Templates and editable mockups are available. The collaboration implementation includes per-user Undo and reconnect handling. Concurrent editing capacity remains unverified. The Gantt widget has passed local Chromium and WebKit checks. See the [roadmap](.planning/ROADMAP.md) for phase verification, deferred checks and upcoming capabilities.

## Explore and contribute

- [User guide](USER_GUIDE.md) — using boards and the canvas.
- [Local and private-cloud setup](SETUP.md) — running Dali in development or operator-managed infrastructure.
- [Technology stack](docs/TECH_STACK.md) — application components and core dependencies.
- [Collaboration recommendations](docs/COLLABORATION.md) — ways to contribute and coordinate work.
- [Milestones](.planning/MILESTONES.md) — archived capabilities and verification limits.
- [Roadmap](.planning/ROADMAP.md) — outstanding work and future plans.

Account boards use the application backend. Earlier browser-local boards and images remain in IndexedDB and can be copied into an account. Clearing browser site data removes browser-local work.

## Run locally

From the repository root:

```sh
./scripts/install.sh
./scripts/start.sh
```

Open **http://127.0.0.1:5173** after the launcher writes **Dali local development ready** to `.gsd/local-dev/dali-dev.log`. Choose **Synthetic Owner** on the explicitly labeled synthetic sign-in page, then create a board from the library. This local flow uses signed OIDC and the application's session and board-permission checks. The synthetic accounts are for development; actual-provider acceptance remains a separate operator check.

The launcher compiles the backend and starts Vite, the application API on port **5174**, and the synthetic identity provider on port **5175**, all bound to `127.0.0.1`. Run `./scripts/stop.sh` to stop the services together. Running `./scripts/start.sh` again retains local account boards and valid sessions: the SQLite database, generated session secret, launcher PID and log live in the ignored, private `.gsd/local-dev/` directory. Keep that directory and the same UI/provider ports when restarting. Back up the whole directory while stopped if you need to preserve this local development data. Browser IndexedDB is left intact.

The same commands are available through npm:

```sh
npm run install:local
npm run start:local
npm run stop:local
```

Ports fail explicitly when occupied. `--port <port>` (or `DALI_DEV_UI_PORT`), `DALI_DEV_API_PORT`, and `DALI_DEV_OIDC_PORT` select alternate loopback ports. Use a separate `DALI_DEV_STATE_DIR` for an independent local environment; changing the saved UI/provider origins in an existing directory is rejected to preserve account identity. Keep custom runtime storage outside publishable source. The launcher refuses `NODE_ENV=production`.

When `DALI_DEV_STATE_DIR` is set, the start and stop scripts store their PID and log in that same directory.

For frontend work against an independently configured backend, use:

```sh
DALI_API_PROXY_TARGET=http://127.0.0.1:3000 npm run dev:ui -- --host 127.0.0.1
```

`dev:ui` starts Vite. `DALI_API_PROXY_TARGET` configures `/api` and `/auth` forwarding for both Vite development and preview, defaulting to the backend's loopback port **3000**. Register the matching frontend `/auth/callback` origin with that backend/provider. The browser-test harness selects its own proxy targets and disposable state. Production startup remains [server/app.ts](server/app.ts) (operator-configured application entrypoint), independent of synthetic development/provider code.

## Verify

```sh
npm exec playwright install -- chromium firefox webkit
npm run typecheck
npm test
npm run test:dev
npm run build
npm run test:browser
```

`test:dev` runs a bounded Chromium startup/restart regression using isolated ports and private temporary state, plus port-collision and failed-start cleanup checks. The browser runner starts loopback development and production-preview servers. It runs Chromium against both builds and Firefox/WebKit against the production build. Each test receives isolated browser storage. Unexpected console errors and page exceptions fail tests automatically.

To use a custom browser cache, set `PLAYWRIGHT_BROWSERS_PATH` to the same external directory for both the install and test commands. Test reports and generated builds are ignored by Git.

The optional fixture negative control must fail on the injected page exception:

```sh
DALI_ERROR_CONTROL=1 npm exec playwright test -- tests/community.spec.ts --project=dev --grep 'unexpected page error'
```

Missing targeted suites also fail:

```sh
npm test -- src/canvas/nonexistent-control.test.ts
npm exec playwright test -- tests/nonexistent-control.spec.ts --list
```

## Toolchain and compatibility

The local verification environment uses Node **26.7.0**, npm **11.19.0**, and Playwright **1.62.1** with Chromium **151.0.7922.34**, Firefox **153.0**, and WebKit **26.5**. The inherited `@blocksuite/icons` package declares Node `>=18.19.0 <23.0.0`, so npm warns on Node 26. The checks above establish the tested environment; the engine warning remains an upstream compatibility constraint.

BlockSuite stays at **0.22.4**. Vite **7.3.6**, React plugin **5.2.0**, vanilla-extract plugin **5.2.6**, and Vitest **4.1.11** form the maintained local build. Vite's [release policy](https://vite.dev/releases) (maintained release lines) lists 7.3 for important and security fixes. Its [migration guidance](https://vite.dev/guide/migration) (native decorator limitation in Vite 8's Oxc transform) explains the choice to retain Vite 7's esbuild path for this editor.

The configuration retains ES2022 and assignment-style class fields in both source and dependency transforms, plus vanilla-extract CSS processing. A scoped optimizer hook leaves BlockSuite's raw CSS modules to the normal Vite transform so they receive compiled styles. `tsconfig.blocksuite-paths.json` maps type checking onto shipped declarations; regenerate it with `node scripts/gen-blocksuite-paths.mjs` if the editor package inventory changes. Large inherited syntax-highlighting/editor chunks produce a build size warning.

## License and public content

[LICENSE](LICENSE) (Dali and upstream MIT notices) preserves both copyright and permission notices. Source attribution links to the pinned upstream repository. Examples and verification fixtures use synthetic content. Operator-specific identity and deployment configuration belongs in external operator-controlled infrastructure.
