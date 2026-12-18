<!-- generated-by: gsd-doc-writer -->
# Collaboration recommendations

Dali is developed in the open and is intended for teams planning together on a visual canvas. This document offers practical ways to contribute and use the collaboration features while keeping current implementation status clear.

## Collaborating on the project

The repository does not define a formal issue triage or pull request policy. The following steps are recommendations for contributors:

1. Read the [README](../README.md) (project overview and local quick start), [SETUP](../SETUP.md) (local and private-cloud setup), and [roadmap](../.planning/milestones/v1-ROADMAP.md) (human-readable completed work and future plans) before choosing work.
2. Search existing issues and discussions, or open one, to align on the problem and intended outcome before making a broad change. Include a concise goal, expected behavior, and any user-facing or compatibility impact.
3. Work in a focused branch and keep changes scoped to one improvement. Use synthetic names, example domains, and fabricated board content in code, tests, logs, documentation and screenshots.
4. Run the checks relevant to the change. The [README verification section](../README.md#verify) (repository checks for types, unit, browser and build) lists the available commands. State which checks ran and any environment-dependent checks that remain.
5. Update the relevant user or technical documentation when behavior, setup, configuration or operational expectations change. Link issues and pull requests to the related roadmap item when applicable.
6. In a pull request, explain the problem, the change, how it was checked, and any known limits. Add screenshots only when useful, and ensure they contain synthetic content.

These are community-facing recommendations, not a claim that the repository has an established contribution template or mandatory branch naming convention.

## Collaborating in Dali today

Dali provides authenticated board access and durable account boards. A board owner can grant another eligible member **editor** or **viewer** access and can revoke a grant. Editors can change board content; viewers have read-only access, subject to the access rules implemented by the service. See the [user guide](../USER_GUIDE.md) (how to use the board library and canvas) and [setup guide](../SETUP.md) (how to run a local or privately operated instance).

The codebase also contains live document synchronization and presence behavior. The complete real-time collaboration milestone remains in progress: the approved acceptance includes concurrent authenticated editing, presence, reconnect and personal undo behavior, mind-map collaboration, and a 20-participant validation. The 20-person scenario is a validation target, not a cap or a claim about production capacity. Check the [roadmap](../.planning/milestones/v1-ROADMAP.md) (current delivery state and future work) for the current milestone status before relying on a particular behavior for a team session.

## Recommendations for a team session

- Assign an owner to create the board and invite participants with the least access they need: editor for people contributing content and viewer for people who only need to review.
- Agree on a simple board structure and facilitation approach before a large working session. Use frames, headings, colors and mind maps to make areas and outcomes easy to scan.
- Have participants use their own authenticated accounts and open the shared board from the library. Avoid sharing account credentials.
- Keep a separate copy or export of important outcomes when a team needs an independent deliverable; follow the board's displayed save state before leaving.
- Treat live presence, simultaneous edits, reconnect recovery and participant-scale behavior according to the current product and roadmap status. Report reproducible problems with browser, steps, expected result and observed result, using synthetic content.

## Privacy and publication

Keep repository content organization-neutral. Do not contribute private customer or organizational data, real internal screenshots, credentials, tenant identifiers, production domains, deployment settings, or private operational evidence. Operator-specific identity and deployment configuration belongs in operator-controlled infrastructure outside this repository. Use synthetic examples and review changes and outgoing history before publication.

See [deployment documentation](deployment.md) (operator-controlled production topology) and [operations documentation](operations.md) (backup and recovery handling) for service operation guidance.

## Facilitate a private vote

An Owner or Editor can select eligible cards, open **Voting**, explicitly invite current writers and assign each person an allowance from 1 to 99 (default 5). Each invitee chooses **Join voting** before casting votes. Joining is voluntary, and participants may leave votes unspent. During the session, each participant sees only their own confirmed ballot and remaining allowance; observers and facilitators receive no live totals or other participants' progress. An unconfirmed action stays pending until its original receipt is checked.

Any current Owner or Editor can end or cancel the session through confirmation. Ending reveals aggregate results and removes personal ballots from the current database. Canceling discards ballots without creating results. Deleting a card during voting returns its votes; Undo makes it eligible again but requires deliberate recasting. The panel displays only the latest session, while completed aggregates and minimal action receipts remain for the board's lifetime. The canvas and its discussion remain editable after voting.

## Copies, recovery and voting retention

Ordinary duplication, editable file export/import and private recovery copies transfer canvas content without voting sessions, invitations, personal ballots, pending voting intentions, receipts or aggregate totals. A new copy opens with idle voting; authorized writers can deliberately start a new session there. The original board's voting remains on that board. Images and comments continue to follow their existing transfer rules: ordinary canvas copies omit comment threads, while a recovery archive or private recovery fork can preserve its captured comment companion.

A full operator database backup preserves voting state at its point in time. Restoring that backup retains the corresponding active or completed voting state under a fresh recovery epoch. Ending or canceling a session cannot erase ballots already present in older backups. Operators manage backup retention separately; see [operations documentation](operations.md) (point-in-time backup, restore and retention responsibilities).
