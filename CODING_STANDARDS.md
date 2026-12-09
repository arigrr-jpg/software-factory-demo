# Coding Standards

The factory's agents (implement, review, decompose) read this file. The rules
themselves live in `AGENTS.md` and the instruction files, so humans and every agent
read the same source:

- [`AGENTS.md`](AGENTS.md): project
  overview, data-layer and Astro patterns, required checks.
- [`.github/instructions/`](.github/instructions/): per-area rules. Read the
  ones whose `applyTo` matches the files you touch:
  - `astro.instructions.md`: pages, components, layouts
  - `drizzle.instructions.md`: schema and migrations
  - `style.instructions.md`, `ui.instructions.md`: Tailwind and UI
  - `unit-tests.instructions.md`: Vitest
  - `playwright.instructions.md`: end-to-end tests

## Factory rules

- Data access goes in a helper under `src/lib/` that takes `db` as a
  parameter, with Vitest tests beside it. Pages call the helper from
  frontmatter; they never hold query logic.
- Schema changes go in `db/schema.ts` with a generated migration
  (`npm run db:generate`).
- `npm run check` (lint, both type checks, unit tests) and `npm run build`
  pass on every commit. For UI changes, `npm run test:e2e` passes too.

## Comments

Code in `src/`, `db/`, `api/` and `.sandcastle/` carries no comments: the
`local/no-comments` rule in `eslint.config.js` rejects them. Only these
directives are allowed: `eslint-disable`/`eslint-enable`, `@ts-expect-error`,
`///` references and shebangs. Workflows in `.github/workflows/` keep their
comments.

Before you delete a comment, check whether it holds information that exists
nowhere else. If it does, move that information to where it belongs:

| What the comment says | Where it goes |
|---|---|
| It repeats the code | Delete it |
| An intent the code can express | A name, an extracted function or a type (e.g. `Cents` instead of "amount in cents") |
| An expected behavior | A test whose name states it |
| App domain vocabulary | `GLOSSARY.md` |
| A decision with rejected alternatives | An ADR in `docs/adr/` |
| A rule for whoever writes code | This file or `.github/instructions/` |
| Configuration and environment | `README.md` |
| Why something changed | The commit message |
| A workaround or pending work | An issue (`.scratch/<feature>/issues/`, see `docs/agents/issue-tracker.md`) |

`AGENTS.md` and specs are never destinations. The commit or pull request
lists every removed comment as `borrado` or `movido → <destino>`.
