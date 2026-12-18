---
created: 2026-10-30T16:23:52.869556+00:00
title: Require visual UX audits before phase and milestone closure
area: planning
severity: minor
files:
  - AGENTS.md
  - .planning/ROADMAP.md
  - .planning/STATE.md
audit_acknowledged:
  milestone: v1
  at: 2026-12-18
---

## Problem

The user requests a recurring visual UX audit before the end of every phase or milestone, using the Impeccable skill and exporting the results in a visual format. The user confirmed Minor severity as a workflow improvement.

## Solution

Add an explicit pre-closure audit step to the project's phase and milestone workflow. Use `$impeccable` to review the current rendered UI, applying its UX critique and technical audit guidance as appropriate. Respect its bounded inspection/fix/confirmation cadence and existing product/design context.

Export a reviewable visual report (for example, a self-contained HTML report or PDF) with annotated screenshots, prioritized findings, affected surfaces, recommendations and verification scope. Include desktop and narrow/mobile views where applicable. Keep a Markdown companion for traceability and link the visual artifact from phase or milestone verification records.

Use synthetic data in repository artifacts. Record actual candidate/browser/viewport and clearly label untested states. Record issue dispositions before closure, keeping unresolved findings visible. For phases with no UI changes, explicitly document the applicable existing surfaces or the reason a new visual inspection is not applicable. Exact report format and workflow wiring will be finalized when this task is implemented.
