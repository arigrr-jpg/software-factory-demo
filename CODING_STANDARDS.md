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

## Where a comment's information goes

Source files (`.ts`, `.astro`, `.mjs`) hold no comments: the local ESLint rule
`local/no-comments` in `eslint.config.js` fails on any comment except tool
directives (`eslint-disable`/`eslint-enable`, `@ts-expect-error`, `///`
references and shebangs). Workflows in `.github/workflows/` are YAML and keep
their comments.

When you would write a comment, or the lint flags one, put its information
here instead:

| What the comment says | Where it goes |
|---|---|
| It repeats the code | Nowhere: delete it |
| An intent the code can carry | A name, an extracted function or a type (e.g. a `Cents` type instead of "amount in cents") |
| An expected behaviour | A test whose name says it |
| App domain vocabulary | `GLOSSARY.md` |
| A decision with rejected alternatives | An ADR in `docs/adr/` |
| A rule for whoever writes code | This file or `.github/instructions/` |
| Configuration and environment | `README.md` |
| Why something changed | The commit message |
| A workaround or something pending | An issue |

`AGENTS.md` is never the destination: it loads in every session and only
points to where things are. Nor is a spec: it lives in `.scratch/` and is
thrown away.

Each commit or pull request that removes comments lists every one as
*deleted* or *moved → destination*.
