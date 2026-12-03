# Coding Standards

The factory's agents (implement, review, decompose) read this file. The rules
themselves live in the Copilot instruction files, so humans and every agent
read the same source:

- [`.github/copilot-instructions.md`](.github/copilot-instructions.md): project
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
