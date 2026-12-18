# Phase 6: Follow Me — Research

**Researched:** 2026-10-20
**Domain:** Authorized ephemeral camera sharing, presentation arbitration and browser fullscreen
**Confidence:** MEDIUM overall; direct source observations below are verified, proposed algorithms require implementation validation.

<user_constraints>
## User Constraints (from CONTEXT.md)

The following decisions and discretion are copied verbatim from [06-CONTEXT.md](06-CONTEXT.md) (accepted Phase 6 behavior). [VERIFIED: .planning/phases/06-follow-me/06-CONTEXT.md:16-41]

### Ordinary following
- D-01: Clicking a participant's avatar starts following that person's viewport at any time during collaboration, regardless of whether they are presenting. Any participant may follow; ordinary follow targets are not restricted to presenters or writers.
- D-02: Different participants may independently follow different people. The single-presenter restriction applies only to explicit presentation.
- D-03: Manual pan or zoom immediately stops following and allows independent navigation.
- D-04: Show Following {Name} and a Stop following control. Stopping keeps the current viewport.

### Explicit presentation
- D-05: Start presenting is a separate action. It enters full screen for the presenter and hides editing controls.
- D-06: Only Owners and Editors can present. Viewers may follow anyone and join presentations.
- D-07: Only one presenter may be active per board. Other participants' Start presenting control is disabled and identifies the current presenter; the presenter must stop before another person starts.
- D-08: Others see {Name} is presenting with Join. Each person opts in; no automatic enrollment.
- D-09: Join automatically requests full screen and starts following the presenter. Full screen is part of joining, not an optional additional action.
- D-10: Hide editing controls for the presenter and joined participants. Keep compact Stop presenting or Leave presentation controls available.
- D-11: Exiting full screen ends that person's presentation participation. For the presenter this ends the presentation; for a joined participant this leaves it.
- D-12: When presentation ends, end presentation-linked following and keep current viewports. Ordinary avatar-based following remains independent.

### Disconnection and authority
- D-13: Stop following when the followed participant disconnects. If the presenter disconnects, end the presentation and release joined followers from full screen. Rejoining requires an explicit action.
- D-14: Preserve existing board authorization, account isolation, permission-loss handling and session expiry. Research and plans must revalidate eligibility for presenter actions and avoid exposing revoked board state.

### Agent discretion
- Choose implementation details, layout and accessible semantics consistent with existing canvas/presence controls.
- Research platform fullscreen constraints, connection identity, follow cycles, different viewport sizes and event sequencing; surface consequential gaps rather than inventing approval.
- Browser refusal of fullscreen must be handled truthfully and safely; document the required failure behavior in UI planning without claiming the browser can be forced to grant fullscreen.

### Deferred Ideas

Phase 5 high-concurrency stability (999.9), roster viewport overflow (999.10), text-shape measurement verification (999.11), and remaining Phase 5 acceptance (999.12) remain deferred by user direction. Phase 6 must retain these provenance limits.
</user_constraints>

## Summary

Extend the existing authenticated ephemeral presence path with camera and follow topology, and add authoritative board presentation ownership alongside the live connection broker. Keep these outside durable document updates and undo. Existing presence accepts only `['cursor', 'selection']`, collapses connections to accounts and deliberately removes Viewer cursor/selection; camera publication requires an explicit extension for every readable role. [VERIFIED: server/boards/presence.ts:2-38]

The browser mode controller must coordinate two independent successes: actual fullscreen entry and current server admission. Request fullscreen directly from Start/Join activation, then await server work; cancel, permission changes, route disposal and delayed completions must all retire the same attempt. Fullscreen requires transient activation and is asynchronous. [CITED: https://fullscreen.spec.whatwg.org/#dom-element-requestfullscreen]

**Primary recommendation:** Implement one scoped client follow/presentation controller, one server presentation registry, and a small native viewport adapter. The architectural algorithms below are proposed engineering defaults within the accepted discretion, not additional user decisions. Verify them with small synthetic multi-context tests before expanding the changed-surface browser matrix.

## Architectural Responsibility Map

| Capability | Primary tier | Secondary tier | Recommended responsibility |
|---|---|---|---|
| Camera publication and application | Browser | API transport | Model-space camera snapshot, gesture provenance, resize handling |
| Follow topology and identity | API | Browser | Connection-fenced targets, cycle prevention; avatar account selection |
| Presenter election | API | Browser | Fresh writer authority, one owner, token-fenced stop |
| Fullscreen entry/exit | Browser | — | User activation, actual browser state, cancellation and recovery |
| Editing suppression | Browser | Existing API guards | Mode-specific editing inhibit combined with current access |
| Access removal | API | Browser | Fresh authorization before delivery; scoped cleanup and neutral UI |
| Persistence | Existing storage | — | No new durable camera/presentation state recommended |

## Project Constraints (from AGENTS.md)

The source requires organization-neutral content/history, synthetic evidence and example domains, operator-controlled deployment settings outside the repository, retained upstream notices, and review of staged/outgoing content before publication. It forbids private organizational information, credentials, host paths and deployment configuration in research or caches. Personal author attribution is permitted. If private history is found, publication stops for reviewed remediation. [VERIFIED: AGENTS.md:3-13]

Use GSD, read the approved project/requirements/roadmap, deliver sequential phases, execute approved plans, pause for blockers/consequential decisions, assign explicit file ownership for parallel work, research before planning, check plans before execution, verify requirements afterward, honor model configuration, keep PR summaries concise, and run static/relevant checks before commits/PRs. [VERIFIED: AGENTS.md:15-27]

Keep the initial product boundaries: extend upstream canvas, authenticated boards, durable collaboration and listed canvas capabilities; roadmaps remain ordinary objects; MCP creation and Plane integration stay deferred; ClickUp imports stay excluded. [VERIFIED: AGENTS.md:29-31]

<phase_requirements>
## Phase Requirements

| ID | Approved wording | Research support |
|---|---|---|
| FOLLOW-01 | “Participants can follow a presenter's viewport and leave following to navigate independently.” | Camera transport, ordinary follow plus explicit presentation, gesture detach, fullscreen lifecycle and permission cleanup |

[VERIFIED: .planning/REQUIREMENTS.md:47-47] The accepted context expands the implementation contract to ordinary avatar following and the presentation behavior reproduced above.
</phase_requirements>

## Standard Stack

Retain the existing installed stack; this phase needs no new dependency or version upgrade. These are declared versions, not claims about latest registry releases. [VERIFIED: package.json:43-73]

| Existing dependency | Verbatim declaration | Use |
|---|---|---|
| Native canvas | `"@blocksuite/affine": "0.22.4"` | Pinned viewport, selection and editing integration |
| Shell | `"react": "^18.3.1"` | Status, invitation, avatar controls |
| API | `"fastify": "5.12.5"` | Existing authenticated routes |
| Durable document | `"yjs": "13.6.31"` | Preserve existing document behavior |
| Unit tests | `"vitest": "4.1.11"` | Camera math, state machines, server admission |
| Browser tests | `"@playwright/test": "^1.62.1"` | Synthetic native multi-context verification |

### Package Legitimacy Audit

No package installation is proposed. Registry/latest-version and installation-legitimacy checks therefore do not apply to this phase. Preserve the lockfile. Context7 resolved the official BlockSuite repository, but its answer covered current turbo rendering rather than the pinned viewport API; use the installed pinned implementation for the adapter. [CITED: https://github.com/toeverything/blocksuite]

## Architecture Patterns

```mermaid
flowchart LR
  A[Avatar or Start / Join activation] --> C[Scoped browser controller]
  C -->|camera or follow intent| API[Authenticated live API]
  API --> AUTH{Fresh board and connection authority}
  AUTH -->|allowed| REG[Ephemeral camera topology and presenter registry]
  AUTH -->|denied| CLEAN[Retire operation and remove protected UI]
  REG -->|authorized poll snapshot| C
  C -->|Start / Join user activation| FS[Browser fullscreen request]
  FS -->|real state and promise result| C
  C -->|current target and mode| VP[Native viewport adapter]
  VP -->|manual navigation| C
  C -->|detach first| VP
```

### Integration inventory

Read these source locations during implementation; names below are source references, not proposed creation-path claims.

| Source | Observed seam and implication |
|---|---|
| [presence.ts](../../../../src/canvas/account/presence.ts) (client publication and overlays) | `viewportUpdated.subscribe(render)` currently redraws only; publication uses cursor/selection and a 100 ms queued timer. Extend with coherent camera publication and avoid endless resend loops. [VERIFIED: src/canvas/account/presence.ts:24-28,68-84] |
| [presence.ts](../../../../server/boards/presence.ts) (server validation and account roster) | `PresenceParticipant` contains account identity/activity/cursor/selection; latest activity chooses an account representative. Separate camera session selection from cursor activity. [VERIFIED: server/boards/presence.ts:2-4,21-38] |
| [live-source.ts](../../../../src/canvas/account/live-source.ts) (scoped authenticated transport) | Requests check current runtime before and after fetch; role change calls authorization-loss handling; presence applies before the document revision early return. Put presentation metadata on this ephemeral side of that boundary. [VERIFIED: src/canvas/account/live-source.ts:76-115] |
| [collaboration.ts](../../../../server/boards/collaboration.ts) (authenticated live routes) | Presence uses `'read'`, reservations use `'write'`; poll reauthorizes each wake and before delivery. Reuse both patterns, and include presentation/follow changes in poll versioning. [VERIFIED: server/boards/collaboration.ts:116-133,185-218] |
| [reservations.ts](../../../../server/boards/reservations.ts) (live connection lifetime) | `LiveConnection` is `{ id: string; boardId: string; accountId: string; tabId: string }`; reconnection replaces same-tab connections; `CONNECTION_TIMEOUT = 30_000`; held polls protect live transport. Tie presentation cleanup to all broker removal paths. [VERIFIED: server/boards/reservations.ts:3-6,15-47,124-130] |
| [blocksuite-editor.ts](../../../../src/canvas/blocksuite-editor.ts) (native host integration) | Refreshes pointer geometry before native/reservation/presence listeners. Install manual-navigation interception at a deliberate ordering point and retain cleanup. [VERIFIED: src/canvas/blocksuite-editor.ts:173-189] |
| [ViewportControls.tsx](../../../../src/canvas/ViewportControls.tsx) (zoom and history controls) | Keyboard shortcuts, fit, preset and zoom buttons invoke native operations directly. Route every actual navigation action through a detach hook. [VERIFIED: src/canvas/ViewportControls.tsx:24-38,51-75] |
| [mutation-guard.ts](../../../../src/canvas/account/mutation-guard.ts) (write authority) | Current account, board and generation determine authority, and local mutation checks include `store.readonly`. Compose presentation inhibition with this authority rather than restoring a stale boolean. [VERIFIED: src/canvas/account/mutation-guard.ts:10-28] |

### Camera transport and mapping

Proposed camera payload: model-space center, zoom, visible model width/height, per-connection camera sequence and origin provenance. Validate finite bounded coordinates, strictly positive dimensions, allowed zoom range, bounded sequence and exact keys. Derive account identity and connection ownership on the server. Never accept a client-supplied role, display name or arbitrary account owner.

Publish initially when the viewport is usable, on independent camera changes, and on relevant size changes. Viewer camera publication must remain allowed even though Viewer cursor/selection stay suppressed. Existing Viewer stripping is explicit: `cursor: identity.role === 'viewer' ? null : cursor` and `selection: identity.role === 'viewer' ? [] : selection`. [VERIFIED: server/boards/presence.ts:18-19]

Recommended mapping: contain the target's visible model rectangle, centered on the target center, preserving aspect ratio. For follower CSS dimensions W/H and native outer scale S, calculate `zoom = min(W / modelWidth, H / modelHeight) / S`, then clamp using the native zoom bounds. Extra space is expected on different aspect ratios; never distort coordinates. Reapply after fullscreen/resize completion and retain the latest source camera. The pinned transform divides screen distances by both `zoom` and `viewScale`; `viewScale` is `boundingClientRect.width / _cachedOffsetWidth`. [VERIFIED: node_modules/@blocksuite/std/src/gfx/viewport.ts:35-46,216-223] This mapping is an engineering default under the explicit viewport-size discretion.

Use nonanimated camera application and skip equal normalized snapshots. Resize must not detach: the native implementation itself changes center during resize and emits size updates. [VERIFIED: node_modules/@blocksuite/std/src/gfx/viewport.ts:135-160] Remote changes must never enter undo, trigger reservations, or steal focus.

### Deterministic multi-session following and cycles

Maintain a connection-level camera roster separate from the account-deduplicated display roster. On avatar activation select the eligible live camera session with the newest **independent navigation** sequence, breaking ties by stable connection identifier. Pin that session for the subscription; cursor motion in another tab must not jump the follower. On pinned-session removal, detach and require explicit follow again, even if another session of the account remains. Use the approved unavailable-view copy for that case rather than falsely saying the whole account left. Presentation always pins its exact owner connection.

Track follow edges authoritatively at connection level. Atomically accept an edge only if its target is live, same-board, readable and cannot reach the requesting connection through existing edges. A simultaneous A→B / B→A race must admit at most one edge. The rejected attempt preserves the current camera and uses the approved unavailable-view outcome. Self-session follows are excluded by the avatar UI and validated server-side.

Forward the root camera's canonical model rectangle through follow chains rather than repeatedly expanding each follower's fitted rectangle. Otherwise A→B→C with differing aspect ratios can progressively zoom out. Include origin connection and origin camera sequence, suppress duplicate application/publication, and publish topology changes independently from camera activity. Verify that followers remain valid ordinary follow targets and that a manual gesture detaches before publishing their new independent camera.

These are proposed safety algorithms, not existing capabilities. Their acceptance tests must cover two- and three-node cycles, concurrent edge creation, same-account tabs, target replacement and asymmetric viewports.

### Presenter arbitration and fresh eligibility

Use one ephemeral registry per running collaboration service, owned alongside the broker. Record board, owner connection, unique presentation identifier, monotonic version, attempt identifier and provisional/active admission. Perform fresh writer authorization and atomic check-and-set before any asynchronous gap. Only the matching owner connection and presentation/attempt fence may stop or confirm it.

Recommended flow: request fullscreen synchronously; after it succeeds, claim/confirm presentation with fresh writer authority, and publish an invitation only for an active confirmed presentation. If using a provisional server claim, expire it and provide attempt-keyed cancellation so a lost HTTP response cannot strand ownership. Duplicate start requests for one attempt are idempotent. A delayed stop for an old presentation cannot clear its successor.

Recheck owner eligibility while preparing every snapshot, including snapshots requested by other users: an owner that becomes Viewer must lose presentation immediately on detection. Poll's existing role guard is `'read'` and its Viewer branch currently only releases edit reservations, so presentation release needs explicit integration. [VERIFIED: server/boards/collaboration.ts:199-207]

Join validates the exact current presentation identifier and current readable connection; an invitation from an ended presentation cannot join a successor implicitly. Only confirmed joined state consumes presentation camera updates. Server authority cannot attest that a browser truly entered fullscreen; the honest browser state machine owns that local fact.

### Fullscreen state machine and late completions

The approved UI contract already specifies pending, cancel, failure, exit-failure and permission-loss behavior. Apply [06-UI-SPEC.md](06-UI-SPEC.md) (approved E1–E5 interaction/copy/accessibility contract), especially E3–E5. [VERIFIED: .planning/phases/06-follow-me/06-UI-SPEC.md:98-130]

Each attempt captures runtime generation, connection identity, desired presentation identifier and a local operation token. Invoke `requestFullscreen()` before the first `await`; then finish safe local editing and await admission. While pending, keep a compact cancellation control within the fullscreen root. Activate only if the operation is still current, authorization is current, the authoritative presentation matches, and `document.fullscreenElement` is the expected root. A user can exit fullscreen while the server request is pending; this cancels the operation permanently. [CITED: https://fullscreen.spec.whatwg.org/]

On cancel/stop/leave, detach first, retire the token, release matching server ownership, then request fullscreen exit. Reconcile both promises and actual `fullscreenchange`. A late fullscreen success after cancellation must request compensating exit only if the old attempt still owns that root, never close a newer attempt. A late server success must release only its own fence. Aborting fetch alone does not establish that the server did not commit.

Preserve an existing ordinary subscription separately while presentation enrollment is pending. Failure restores it if its target remains valid. During active presentation it must not compete for camera writes. On leaving presentation keep the current viewport; do not automatically resume a suspended subscription and move the camera. Other clients' ordinary subscriptions remain independent of presentation ending. Treat this as explicit planner implementation detail and test it against D-04/D-12.

Editing inhibition needs a dedicated composable mode flag and native lifecycle integration. First finish active text editing through the reservation lifecycle, retain pending saves, then inhibit mutation. On exit recompute current write eligibility. Never blindly set readonly false. Existing disconnection handling ends editing via `gfx.selection.set({ elements: gfx.selection.selectedElements.map(model => model.id), editing: false })`; use the lifecycle as a reference, not wholesale disconnection. [VERIFIED: src/canvas/account/reservations.ts:463-470]

Manual navigation detection belongs at actual native navigation dispatch and explicit zoom controls. Distinguish wheel/hand/Space-middle drag, touch pan/pinch and keyboard canvas navigation from object dragging, browser zoom, roster scroll and remote/resize updates. Detach before the first applied navigation delta; the same gesture must continue normally. Classifying every viewport update as manual will immediately cancel legitimate following.

## Don't Hand-Roll

| Problem | Use existing capability | Planner direction |
|---|---|---|
| Identity, session and board admission | Existing mutation/session and board-capability guards | Reuse on all new actions and outbound snapshots |
| Camera movement | Native viewport controller | Small adapter, no CSS translation substitute |
| Durable changes and undo | Existing document/reservation paths | Keep cameras and session modes ephemeral |
| Fullscreen | Browser API and actual state events | No fake fullscreen-success fallback |
| Component design | Approved manual design system | Reuse existing tokens/buttons/icons |
| Reconnection | Runtime/live source lifecycle | Reconnect transport explicitly; never silently restore follow |

## Common Pitfalls

1. **Cursor activity chooses camera tab.** Keep independent navigation sequence and pinned connection identity separate from account roster activity.
2. **Viewer can follow but cannot be followed.** Exercise Viewer publication as a source as well as a consumer.
3. **Fullscreen request follows network await.** Invoke during the original deliberate activation; exercise refusal and real-browser behavior.
4. **Same revision drops presentation updates.** Process ephemeral state before the document revision gate, and version presentation changes.
5. **Canceled start leaves server ownership.** Idempotent attempt identifier, compensating release, provisional expiry and connection cleanup.
6. **Server stop from an old attempt clears a successor.** Compare presentation token and owner connection on every release.
7. **Readonly restoration overrides revocation.** Derive editing state from current authority plus mode inhibition.
8. **Connection loss is treated as empty board.** Clear subscription safely; reuse existing connection failure/retry UI, never infer target departure from a transient unreadable roster.
9. **Follow chain changes zoom recursively.** Transport canonical origin camera and reject graph cycles.
10. **Controls disappear outside fullscreen root.** Mount Stop/Leave/Cancel and exit-failure recovery inside that root.

These pitfalls are derived implementation risks from the inspected seams and approved failure contract; they are proposed validation targets, not claims that the current application already exhibits those failures.

## Code Examples

Pinned native API, verbatim signature: `setViewport(newZoom: number, newCenter = Vec.toVec(this.center), smooth = false, forceUpdate = true)`. It updates center and delegates zoom clamping to the native controller. [VERIFIED: node_modules/@blocksuite/std/src/gfx/viewport.ts:409-437,515-538]

```ts
// Proposed adapter call; camera and computedZoom are new application values.
gfx.viewport.setViewport(computedZoom, [camera.centerX, camera.centerY], false);
```

```ts
// Proposed browser flow. Application helpers are pseudocode, not existing APIs.
function startFromClick(root: HTMLElement) {
  const attempt = beginScopedAttempt();
  const fullscreen = root.requestFullscreen(); // before any await
  void completeAttempt(attempt, fullscreen);
}
```

The browser method returns a promise; failures and actual fullscreen state must be handled. MDN ([https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen)); normative behavior: WHATWG ([https://fullscreen.spec.whatwg.org/](https://fullscreen.spec.whatwg.org/)). [CITED: https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen]

## Validation Architecture

### Test Framework

Existing scripts are `"test": "vitest run"`, `"test:server": "vitest run --config vitest.server.config.ts"`, `"typecheck": "tsc --noEmit"` and `"typecheck:server": "tsc -p tsconfig.server.json --noEmit"`. [VERIFIED: package.json:30-39] Client configuration explicitly includes `['src/**/*.test.ts']`; server configuration includes `['server/**/*.test.ts']`. [VERIFIED: vite.config.ts:156-160; vitest.server.config.ts:3-8]

Existing browser configuration uses `workers: 1`, `fullyParallel: false`, and projects `'prod'`, `'prod-firefox'`, `'prod-webkit'`. [VERIFIED: playwright.config.ts:9-24] Existing synthetic collaboration fixtures establish Owner/Editor/Viewer contexts and seed native shapes. [VERIFIED: tests/collaboration-presence.spec.ts:7-35]

### Phase Requirements → Test Map

New test files and commands below are **proposed Wave 0 outputs**, not assertions that files exist.

| ID / contract | Behavior | Test type | Proposed command |
|---|---|---|---|
| FOLLOW-01 / D-01–04 | Mapping, target selection, gesture detach, repeated updates | Unit | `npm test -- src/canvas/account/follow.test.ts` |
| FOLLOW-01 / D-02, D-13 | Cycle races, pinned tabs, topology cleanup | Server unit | `npm run test:server -- server/boards/follow.test.ts --maxWorkers=1` |
| FOLLOW-01 / D-06–08, D-14 | Fresh writer election, same-board fences, Viewer denial, stale stop | Server integration | `npm run test:server -- server/boards/presentation.test.ts --maxWorkers=1` |
| FOLLOW-01 / D-05,09–14 | Cancellation, late fullscreen/admission, exit failure, scope change | Unit with injected browser adapter | `npm test -- src/canvas/account/presentation.test.ts` |
| FOLLOW-01 / ordinary native behavior | Avatar follow, Viewer source, unequal sizes, manual pan/zoom | Browser | `npm run test:browser -- tests/follow-me.spec.ts --project=prod --workers=1` |
| FOLLOW-01 / fullscreen behavior | Start, opt-in Join, simultaneous starts, controls hidden, native exit, revocation | Browser | `npm run test:browser -- tests/presentation.spec.ts --project=prod --workers=1` |

Keep fast pure state/math tests under 30 seconds as a planning target; duration is unmeasured. Native suites include startup/build time and need a separate bounded integration budget. Repeat only failing or materially changed coverage, with explicit reporting of failures.

### Sampling Rate

- Per task: focused unit/server command plus affected typecheck.
- Per wave: accumulated Phase 6 focused suites, both typechecks and build once when relevant.
- Final phase gate: the changed-surface Phase 6 browser suites sequentially on the three production browser projects, plus scoped existing access/presence/reservation regressions selected by the actual diff.
- Human validation: real fullscreen entry/exit, Escape, focus restoration, touch/native navigation and native page zoom where automation cannot prove the browser/OS behavior.

Do not launch the repository-wide browser matrix, heavy-load suite or parked Phase 5 measurement/overflow/acceptance gates. Preserve 999.9–999.12 explicitly. Small two/three-context tests establish this feature's behavior; they do not establish 20-user stability.

### Wave 0 Gaps

- Add focused pure camera/topology/state-machine tests and injectable fullscreen adapter.
- Add race-controlled request fixtures for delayed start/join/cancel and wrong-generation responses.
- Add small native browser suites using synthetic roles, native viewport observations and actual activation buttons.
- Verify mutation suppression with an active text editor, pending save, keyboard shortcuts and permission loss.
- Separate mocked fullscreen failure tests from evidence of actual fullscreen success.
- Capture before/after center and zoom on every detach path, plus transport publication counts and document revision stability.

## Security Domain

Security enforcement is not explicitly disabled in configuration; include it in planning. [VERIFIED: .planning/config.json:1-43] Use ASVS as a control taxonomy, not a compliance claim. OWASP currently publishes ASVS via [https://owasp.org/projects/asvs](https://owasp.org/projects/asvs). [CITED: https://owasp.org/projects/asvs]

| Control domain | Applies | Phase control |
|---|---|---|
| Authentication/session management | Yes | Existing authenticated scoped requests, session expiry and identity replacement |
| Authorization | Yes | Fresh writer presenter claims; readable same-board camera consumers; owner-fenced release |
| Validation/business logic | Yes | Bounded finite camera values, bounded topology, idempotent attempt identifiers |
| Browser security | Yes | Fullscreen user activation, visible exit controls, escaped participant names |
| Cryptography | Existing infrastructure only | Reuse cryptographic random identifiers and existing session protection |

ASVS category numbering differs by release; the legacy V2/V3/V4/V5/V6 labels in generic templates should not be represented as current-version verified numbering. Map actual implemented controls to the chosen ASVS release during plan security review.

Threat tests: spoofed connection/account/board (spoofing/elevation), stale takeover/release (tampering), repeated oversized camera/topology traffic (denial of service), revoked-user snapshots (information disclosure), and callbacks applying after runtime replacement (information disclosure/tampering). Validate on server boundaries and client disposal; hiding UI is insufficient authority enforcement.

## Environment Availability

| Dependency | Observed | Scope of observation |
|---|---|---|
| Node / npm | `v26.11.1` / `11.20.0` | Read-only version probes; no compatibility claim inferred |
| Installed canvas source | Available | Pinned viewport implementation read locally |
| Context7 | Available through callable tool metadata | Official repository resolved; query coverage did not supply pinned viewport API |
| Browser runners and synthetic auth | Existing source/configuration | No browser process launched during research |
| Production/operator deployment | Unprobed | Not required for research or synthetic local planning |

[VERIFIED: research tool observations, 2026-10-20] Execution must check runner availability and test-port ownership before its first bounded integration run. No dependency installation is required.

## State of the Art

Keep the installed, source-verified viewport API stable. Current upstream documentation can describe a different implementation than the project's pin, as the Context7 query did here. Browser fullscreen remains an asynchronous, permission-controlled API; the implementation must reconcile actual state with application state. [CITED: https://github.com/toeverything/blocksuite; https://fullscreen.spec.whatwg.org/]

## Assumptions Log

| # | Claim | Risk if wrong | Required disposition |
|---|---|---|---|
| — | No unresolved factual assumptions remain within the repository's documented deployment scope. | — | Scope is the single-writer topology verified below. |

**A1 resolved:** Scope the in-memory presenter registry to the approved single-writer deployment. The manifest declares `"replicas": 1` and `"type": "Recreate"`; the validator enforces `assert.equal(d.spec.replicas, 1, 'single writer replicas')` and `assert.equal(d.spec.strategy.type, 'Recreate', 'single writer replacement')`, with a rejection case that sets replicas to `2`. [VERIFIED: deploy/kubernetes/base/deployment.yaml:7-11; scripts/deployment-smoke.mjs:21-26,149-153] The deployment guide explicitly states “This SQLite topology supports one bounded writer; horizontal scaling is prohibited.” [VERIFIED: docs/deployment.md:5-5] The prior phase records static manifest checks and multiple-writer rejection evidence; these are historical scoped results, not a fresh test run. [VERIFIED: .planning/phases/04-durable-boards-and-recovery/04-14-SUMMARY.md:81-85] No operator environment confirmation is needed to plan against this supported contract. Multi-replica election and deployment expansion remain outside this phase.

Proposed algorithms and proposed file names in this report are engineering recommendations under the approved discretion; they are not claims about existing implementation or user approvals.

## Open Questions

1. **Deployment topology resolved:** Use the existing single-writer deployment contract above. Broker restart drops ephemeral presentation state; clients leave and require explicit re-entry under D-13. Do not introduce durable presentation restoration or multi-replica support.
2. **Native lifecycle integration — RESOLVED:** [06-04-PLAN.md](06-04-PLAN.md) (safe Start/Join and native editing lifecycle) selects `finishCanvasEditing` to complete the existing per-host native editing/reservation lifecycle and await its release/save work before admission. Scoped `acquirePresentationInhibition` tokens compose mutation/input inhibition with current authority, recovery and native readonly state; releasing a token cannot restore obsolete write access, and authorized remote hydration continues. Pending changes remain in the existing save/recovery flow. This resolves the architecture under the accepted discretion. Execution proof remains pending in task 06-04-02's active-editor/fullscreen tests and the final native acceptance gate; parked text measurement verification remains deferred.
3. **Fullscreen browser support:** Runtime probe and actual browser tests determine support. Unsupported/refused behavior is already resolved by the approved UI contract; no additional product approval is required.

## Sources and Metadata

- Repository sources cited inline were opened during this research; no code execution success is inferred from source reading.
- Context7 `/toeverything/blocksuite`: official library resolution and viewport query, with insufficient pinned API coverage. Confidence seam returned **MEDIUM**, including when marked cross-checked.
- WHATWG Fullscreen Standard ([https://fullscreen.spec.whatwg.org/](https://fullscreen.spec.whatwg.org/)): normative browser lifecycle.
- MDN requestFullscreen ([https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen)): browser API usage and rejection.
- OWASP ASVS ([https://owasp.org/projects/asvs](https://owasp.org/projects/asvs)): security verification project.

Research-plan seam selected Context7 and Jina. Jina was not exposed; direct primary web fetch supplied the fullscreen source. The confidence seam returned **LOW** for webfetch even with cross-checking; external claims retain official-source citations rather than being promoted to verified runtime claims. Both research-cache writes failed with a filesystem permission error outside the workspace; the research artifact retains the findings. Graph lookup reported disabled. No new packages, source edits, tests, commits, or operator changes were performed.

**Confidence breakdown:** existing transport/native seams HIGH from direct reads; proposed architecture MEDIUM pending tracers; fullscreen normative behavior cited, browser-specific runtime evidence pending.
**Valid until:** recheck after dependency, transport or browser support changes; review within 30 days if execution has not begun.
