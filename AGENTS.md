# Dali contributor instructions

## Public repository privacy boundary

- Keep all repository content and publishable history organization-neutral.
- Never commit private organizational information, internal product/customer data, real screenshots, private organizational user data, host paths, credentials, tenant identifiers, production domains, deployment settings, or private operational evidence.
- Personal Git author and committer attribution is permitted. Personal authorship alone is not confidential and does not block publication; organization-related private information remains prohibited.
- Operator-specific identity configuration and deployment settings are defined and maintained exclusively in operator-controlled infrastructure outside this repository.
- Public code exposes generic configuration interfaces. Documentation, examples, tests, demos, and screenshots use synthetic data and example domains.
- Apply these rules to planning documents, research caches, generated files, logs, commit messages, and pull requests as well as code.
- Review staged changes and outgoing history before committing or publishing. Ignore rules are defense in depth, not permission to store private material here. Do not force-add private files.
- If private material is discovered in history, stop publication and prepare a reviewed remediation; a later deletion alone does not clean earlier commits.

<!-- GSD:workflow-start source:GSD defaults -->
## Workflow

Use the GSD workflow for project planning and implementation. Read `.planning/PROJECT.md` (scope and constraints), `.planning/REQUIREMENTS.md` (approved acceptance requirements), and `.planning/ROADMAP.md` (approved phase sequence).

- Deliver phases sequentially, one capability at a time.
- Execute automatically within approved plans; pause for blockers or consequential decisions.
- Independent tasks may run in parallel within an approved phase with explicit file ownership.
- Research before planning, check plans before execution, and verify requirements after each phase.
- Use `.planning/config.json` for agent model and reasoning settings.
- Keep PR descriptions to a concise change summary and validation results.
- Verify static errors before commits and complete relevant checks before requesting a PR.
<!-- GSD:workflow-end -->

## Product boundaries

Extend DJAI Open Canvas with applicable upstream notices. Initial release includes mind maps, authenticated board access, durable collaboration validated with 20 concurrent users, facilitation, templates, mockups, technical diagrams, image exports, and a task/date-driven Gantt widget. Roadmaps use ordinary canvas objects. MCP creation and Plane integration are deferred; ClickUp imports are excluded.

<!-- ASTRYX:START -->
Astryx v0.7.25 · 179 components
CLI: run every command as `npx astryx <cmd>` (shown below as `astryx ...`).

SETUP (once, in app entry e.g. main.tsx) — without these, components render unstyled:
  import "@astryxdesign/core/reset.css";
  import "@astryxdesign/core/astryx.css";

WORKFLOW — start every page from a template, never from scratch:
1. `astryx build "<idea>"` — names the template to scaffold from and the parts it lacks.
2. `astryx template <name> <path>` — scaffold it; keep its frame, gap and padding; replace the content.
3. `astryx component <Name>` to read props before using one; `astryx template <Block>` prints a block example to read for a part it lacks. Astryx names differ from other libraries: buttons, badges, tokens and tabs take their text in `label` (Text, Heading and Link take children), booleans start with `is` or `has` (`isOpen`, `isDisabled`), and every input takes `value` and `onChange`.
Changing an existing page? Keep it: skip step 2 and add components inside its sections; read a block example when it helps.
Before you deliver a build, run `astryx doctor --built <dir>`; don't deliver it if it fails.
When asked to share a page as one file, run `astryx experimental export <page.tsx>`: the file opens anywhere and its controls work; `--reverse` gets the source back.

RULES:
- No <div> — components handle all layout and spacing.
- Read `astryx docs layout` before changing a template's frame.
- Dense data = rows (Table, List/Item), not Card-wrapped lists. Badge = counts only.
- Style with component props first, then tokens (var(--color-*|--spacing-*|--radius-*)). No raw hex/px. No StyleX/Tailwind compiler here — don't use xstyle/utility classes directly. Some templates use StyleX and need a compiler plugin; see `astryx docs styling-overview`.
- Palettes and custom colors go through the theme, never :root overrides; so does a denser or roomier app, never gap and padding changes page by page. A change to one kind of part (the sidebar, its selected item, the gaps in a form) is a theme change too, not props on one page. Run `astryx theme add <slug>` to import; in code, extend an imported theme to customize it; `theme eject <slug>` only forks source. See `astryx docs theme`.
- SELF-CHECK: re-read the file; replace any raw <div>/<span>, imported .css/@apply, or hardcoded #hex/px with the component or a token.

`astryx help` lists every command. Key ones beyond the workflow:
  search "<query>"   find any component / hook / doc / template
  discover <words>   integrations you could add
  docs <topic>       getting-started, principles, tokens, theme … (`astryx docs` lists all)
  docs cli           commands and API reference
  docs authoring     build an integration package, and every field it holds
  upgrade --from <old version> --apply   run after a dependency bump
To remove this block, run `astryx init --remove-agents`, which removes it from the agent files at the project root and in the folder you run it in; from any other file it leaves, delete everything from ASTRYX:START to ASTRYX:END.
<!-- ASTRYX:END -->
