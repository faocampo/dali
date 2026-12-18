---
phase: 04-durable-boards-and-recovery
fixed_at: 2026-10-07T20:29:00Z
review_path: .planning/phases/04-durable-boards-and-recovery/04-REVIEW.md
iteration: 1
findings_in_scope: 1
fixed: 1
skipped: 0
status: all_fixed
---

# Phase 4: Code Review Fix Report

**Source review:** [04-REVIEW.md](04-REVIEW.md) (current independent durability configuration finding).
**Summary:** One finding in scope, one fixed, zero skipped.

## Fixed Issues

### CR-01: Production configuration permits volatile SQLite storage

**Status:** fixed and independently re-reviewed; no additional human gate for this configuration correction.
**Files modified:** `server/app.ts` (production configuration validation), `server/preflight.test.ts` (configuration and restart regressions).
**Commit:** `c0da28a`
**Applied fix:** Require an absolute database filesystem path with no surrounding whitespace whenever either supplied or process configuration selects production. Required-value validation also rejects empty and whitespace-only paths. Non-production in-memory fixtures and explicitly injected test databases retain their supported behavior. Existing file-backed WAL/FULL enforcement remains in force.

## Verification

Tests ran in the isolated review-fix worktree, resolving installed dependencies from the parent checkout. Commands were run from that worktree root:

- Before the source fix: `npm run test:server -- server/preflight.test.ts` — 13 passed, six failed. Failures reproduced acceptance of `:memory:`, two relative paths, two whitespace-padded paths, and the production process boundary. An initial sandboxed attempt additionally hit the existing loopback listener permission restriction; the unrestricted repeat produced precisely the six intended assertion failures.
- After the source fix: `npm run test:server -- server/preflight.test.ts server/auth/oidc.test.ts server/storage/backup-scheduler.test.ts` — 97 passed across three files, zero failures/skips. Preflight contributes 19 cases, including blank-path rejection, intentional injected in-memory use, application startup with its readiness remaining fenced when the backup directory is absent, WAL/FULL assertions and persistence of committed synthetic SQL data across application close/reopen at a temporary absolute filesystem path.
- `npm run typecheck:server` — passed in the isolated worktree.
- `npm run typecheck` — isolated-worktree attempt encountered dependency-source TypeScript errors. After fast-forward integration, `npm run typecheck && npm run typecheck:server` passed both checks in the main checkout.
- `git diff --check` and `git diff --cached --check` — passed. Re-read all affected code and reviewed the staged diff for public-repository privacy before committing. All configuration identities and data are synthetic.

The focused restart check verifies committed database data and application initialization. Broader Phase 4 board/save regression and independent review remain orchestrator responsibilities. Infrastructure failure-domain/capacity validation and existing browser exceptions retain their accepted backlog dispositions.

_Fixer: gsd-code-fixer. Iteration: 1._

Independent re-review at c0da28a confirmed CR-01 resolved, zero open findings, and bounded prior-phase compatibility. The synthetic SQL restart test establishes file persistence; it does not establish healthy backup publication or board write admission. Separate current-source Phase 4 operational and browser tests provide that evidence.
