# BKT Bank · agentic development workshop

This repo holds the workshop: the theory (`contenido/`), the hands-on exercises (`exercises/`) and **BKT Bank**, the fictional online bank the software factory builds on (the app lives at the repo root).

BKT Bank (accounts, transactions, cards and a fictional investment portfolio at `/investments`) is a single **Astro 7** site (fully prerendered/static output) styled with **Tailwind CSS v4**. Data lives in a local SQLite database accessed at build time through **Drizzle ORM + Node.js's built-in SQLite driver**; pages query the database directly in frontmatter. There is no client-side UI framework and no backend API, except one Vercel Function (`api/feedback.ts`) for the workshop feedback form.

## Agent notes

- Explore the project before generating code, and read the `.github/instructions/` file whose `applyTo` matches the files you touch.
- Finish a task with the change and its verification; leave no summary markdown files behind.
- Use absolute paths when running scripts and shell commands.
- Commit and push to `main` only when explicitly asked; work on a branch.
- All data is fictional: invented accounts, IBANs, amounts and names. Real personal or banking data never enters the repo.
- The app's UI is in Spanish (`lang="es"`); code, identifiers and commit messages are in English.

## Code standards

### Before each commit

- Run unit tests, lint and type checks through the `quality-checks` skill (it wraps `npm run check`, which the husky pre-commit hook also runs). Run the Playwright E2E suite directly with `npm run test:e2e`.
- For frontend changes, verify `npm run build` and `npm run test:e2e`.
- When changing the data layer (schema, helpers, transforms), update and run the corresponding unit tests. Review existing tests before adding new ones.
- When updating the schema, generate and commit the drizzle-kit migration (`npm run db:generate`).
- When adding functionality, scripts or structure, update the README and this file.

### Formatting

- TypeScript with explicit types for function parameters and return values, especially in `db/` and `src/lib/`.
- Frontend code (TypeScript, Astro) passes ESLint (`npm run lint`).

### Data layer (Drizzle + Node SQLite)

- Tables in `db/schema.ts`; schema changes through drizzle-kit migrations. See `drizzle.instructions.md`.
- Data-access helpers in `src/lib/` take an **injectable `db`** as their first argument so they're testable.
- CSV/seed logic stays as pure functions in `db/transforms.ts`.
- Money is always **integer cents**, signed: negative = debit, positive = credit. Never a float.
- Seed-derived values are deterministic (no `Math.random`, no `Date.now`) and queries order by stable columns, so static builds are reproducible.

### Astro

- Pages, layouts and components are `.astro`. See `astro.instructions.md`.
- Query data in page frontmatter via the `src/lib/` helpers (build time, static output).
- Dynamic routes use `getStaticPaths()` + `export const prerender = true`.
- Keep a branded `404.astro` (unknown routes are real 404s under static output).
- Add a scoped `<script>` only for genuine client interactivity.
- Every interactive or test-relevant element carries a `data-testid`.

### Styling

- Tailwind utility classes only, with the BKT Bank theme: `ink-*` tokens, orange accent, light/dark mode. See `style.instructions.md`.
- Two corner radii from the theme: `rounded-box` (8 px) for whatever groups content and `rounded-control` (12 px) for buttons, button-like links and fields; `rounded-full` for what is round. The only exceptions are the Traza's chart marks, the card chip in `PaymentCard.astro` and the nav's `lg:rounded-none`. `src/lib/radius-norm.test.ts` fails on any other radius in `src/`.
- Meet WCAG 2.1 AA; the E2E suite runs axe in both modes.

### GitHub Actions workflows

- Follow good security practices and set workflow permissions explicitly.
- Comment what each task does.
- Keep the Playwright CI container image derived from the locked `@playwright/test` version so dependency updates use matching browsers.

## npm

- Use public npm (`https://registry.npmjs.org/`) for cloud dependency operations. Committed lockfile tarball URLs stay on public npm; CI rejects other origins.
- **Skills take precedence.** Before running a command directly, check whether a skill covers the task (e.g. `quality-checks`).
- `predev` and `prebuild` run `db:setup` (migrate + seed); you never need to run it by hand before `dev` or `build`.
- If `npm run test:e2e` fails with "exited early", run `npx astro preview stop`.

> [!NOTE]
> TypeScript 7 (`tsgo`) is adopted **side-by-side** for type checking only. ESLint + `typescript-eslint` and `astro check` still use the classic `typescript` package (kept at v6; a Dependabot `ignore` holds it). Keep it at v6 until `typescript-eslint` and `@astrojs/check` support the native API.

## Software factory

- `.sandcastle/agent-workflows/`: scripts and prompts for the label-driven agent workflows (`.github/workflows/agent-*.yml`).
- `.agents/skills/` (linked from `.claude/skills`): skills those agents use.
- `.agents/agents/` (linked from `.claude/agents`): the local flow's agents, `planner`, `implementer` and `reviewer`. See Planning.
- `CODING_STANDARDS.md` and `GLOSSARY.md` are the entry points the factory's agents read. `GLOSSARY.md` holds the **app's** domain vocabulary (accounts, transactions, cards).
- `src/lib/feedback*.ts`, `src/lib/workshop-feedback.ts`, `api/feedback.ts` and `src/components/FeedbackButton.astro`: the "Proponer cambio" menu item (rendered by `AppNav`) that files `agent:triage` issues. It shows only in a static build with `PUBLIC_WORKSHOP_FEEDBACK=true` (the Vercel deploy), never in `astro dev`; the exported workshop repo never sets it. It posts a name and the workshop code to the Vercel Function, which files the issue with a server-side token. The README lists the Vercel environment variables.
- `src/lib/factory-trace.ts`, `src/lib/factory-story.ts`, `src/lib/factory-flow.ts`, `src/lib/factory-access.ts`, `src/lib/factory-format.ts`, `src/lib/factory-groups.ts`, `src/lib/factory-dev-server.ts`, `api/factory.ts` and `src/dev/factory.astro`: the Factory Insights page at `/factory-insights` (the **Traza**), mounted by the same integration as `/tablero`. A scoped script reads the factory's trace from GitHub, read-only, and refreshes it every 15 s: `/__factory` in `astro dev` (`gh api` as you), `/api/factory` in the Vercel build (a read-only `FACTORY_GITHUB_TOKEN`; the page sends the `WORKSHOP_CODE` in `X-Workshop-Code` and `src/lib/factory-access.ts` checks it and caps the pace, so nobody without the code spends the GitHub quota the agents share). It links a run to its ticket by the `run-name` of the agent workflows (`Triage #<n> · <label>`), the `[logs]` link in an agent comment, an `agent/…-<run_id>` branch, or the branch of the ticket's own PR. Keep the `run-name`s naming `#<n>` when you change those workflows. The ticket list nests a spec's tickets (its `spec:<n>` label) under the spec, with how many are done, folded until someone unfolds them or opens one of them. `src/lib/factory-story.ts` turns a trace into what the Traza draws: the runs and the ticket's milestones as steps, each agent's decision (read from its comment) as a card, label changes as one quiet line in GitHub's colours (`agent:in-progress` left out), a **Control humano** card when the factory waits for a person, and a pause marker for every stop of half an hour or more (on a person while `needs-a-human` or `agent:blocked` is on, else in the queue). Keep its verdict patterns in step with the comments the agent workflows post. `src/lib/factory-flow.ts` holds the time and delivery maths: the ticket's flow efficiency (agent, person, nobody), its stops, retries and human interventions, and the overview's yield, the share of the latest tickets that asked for a person (a `needs-a-human` or `agent:blocked` label now, open or closed) and how many wait on one, deliveries over the last seven days, and how the agents' pull requests (`agent/*` branches) ended: merged, closed without merging or open. The overview reads each agent workflow's own latest 100 runs and shows CI (Tests, Despliegue) apart from the agents.
- `scripts/export-workshop.sh` and `workshop-overlay/`: this repo is the source of truth for the workshop repo (`bkt-workshop-agentic`, app under `app/`). The script copies the app, `contenido/`, `exercises/` and `GLOSARIO.md` there, then `workshop-overlay/` on top. Files that must differ in the workshop (its `AGENTS.md`, README, `.github/instructions/`, skills) live only in `workshop-overlay/`; edit them there, never in the workshop repo. The workshop's `docs/presentation/` is the exception: it lives only there, and the script leaves it alone.
- `exercises/*.md` double as the workshop **tickets**, and `BKT-NNN` in a prompt names the one whose frontmatter `id` matches. The frontmatter holds `id`, `tipo`, `temas`, `estado` (the column, named after Jira's Kanban board: `backlog`, `todo`, `in-progress`, `in-review`, `done`), `etiquetas` (the triager's verdict with the factory's label names: `agent:implement`, `needs-a-human`, `agent:blocked`), on a duplicate `duplicado_de`, and optionally `prompt`: the Copilot prompt the board's copy button copies, naming the agent to use, or a list of alternatives, each with its own button. A `backlog` ticket shows no prompt (it waits for the triage); past it the default is `Usa el agente planner para planificar el ticket BKT-NNN` when the triage lists `### Preguntas abiertas` that `### Respuestas` doesn't answer yet, and `Usa el agente implementer para implementar el ticket BKT-NNN` when it doesn't; an `in-review` ticket gets `Usa el agente reviewer para revisar el ticket BKT-NNN`. Labels never pick the column. `src/content.config.ts` loads them; `src/lib/ticket-board.ts` mounts the board (`src/dev/tablero.astro`, helpers in `src/lib/tickets.ts`) at `/tablero`, in `astro dev` and in the static build Vercel deploys.
- The `triager` agent (`.agents/agents/triager.md`, mirrored in `workshop-overlay/.github/agents/triager.agent.md`) triages the tickets as `agent-triage.yml` triages issues and sets their labels. When a run leaves the Backlog empty it moves BKT-101, the ticket that asks for the triage, to `done`. Its screenshots go to `public/evidencia/`, embedded as `/evidencia/<id>-<name>.png` so the board renders them (a relative path fails the build). Change both copies together.
- When you plan or implement a ticket from `exercises/`, set its `estado` to `in-progress` when you start (the `planner` does it before planning), `in-review` once the change is committed and under review, and `done` when the review is over.
- Auto-merge is decided per pull request in `agent-review.yml`: the reviewer's `## Automerge: YES`, both axes PASS, no finding left, an `agent/*` branch and no risky path in the diff, or the PR waits for a person. `agent-implement-spec.yml` builds a spec's tickets on `spec/<n>`, closes each ticket when its PR merges there (a ticket under review carries `agent:in-review`), and opens the `spec/<n>` → `main` PR, which a person always merges. The README lists the repo settings auto-merge needs.
- `.github/workflows/deploy.yml`: deploys to Vercel production after `Run tests` passes on a push to `main` (or on a manual run). `vercel.json` turns off Vercel's own Git deploys. Needs the `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` repo secrets.

## Agent skills

### Issue tracker

Local markdown under `.scratch/` (gitignored): `to-spec` writes `.scratch/<feature>/spec.md`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: `GLOSSARY.md` at the root. See `docs/agents/domain.md`.

### Planning

The local flow runs as three agents, and the person starts each one; no agent runs another. Start a session with `planner` (`claude --agent planner`):

- `planner` aligns on a plan with `to-plan` (`.agents/skills/to-plan`) as numbered proposals before any code. On a ticket whose triage left `### Preguntas abiertas`, it asks the person only those same questions, each with its recommended answer so that `ok` accepts them all, writes the answers into the ticket under `### Respuestas`, sets its `etiquetas` to `[agent:implement]` and goes straight to the spec. Once every open question has an answer, the board's default prompt for the ticket is the implementer's. The `spec` reply closes the plan: `planner` writes the spec itself with `to-spec` (`.agents/skills/to-spec`, adapted from mattpocock-skills) in Spanish to `.scratch/<feature>/spec.md`, because no other agent can see the conversation, gives the implementer's prompt and stops.
- `implementer`, started by the person with a spec or a ticket, builds it on a branch, commits with the checks green, doesn't push and opens no pull request. It ends with the reviewer's prompt.
- `reviewer`, started by the person when they want a review, runs `code-review` against the spec from `git merge-base main HEAD`, fixes what nobody has to decide and replies in the chat with only the decisions. Last it runs `review-report` (`.agents/skills/review-report`), which writes the verdict as an HTML page in `.scratch/` (`revision-<id>.html` for a ticket, `<feature>/revision.html` for a spec) and opens it in the browser. Skipping it leaves the ticket `in-review`.

The agents and the `to-plan`, `to-spec` and `review-report` skills are mirrored in `workshop-overlay/.github/agents/` and `workshop-overlay/.github/skills/` (with `app/` paths and the `code-review` skill): change them in both places. `workshop-overlay/.opencode/agents/` links every agent there for opencode; a new agent needs its link too.

## Workshop glossary

`GLOSARIO.md` is the canonical vocabulary of the workshop (in Spanish). Read it before writing theory, slides, exercises, prompts or skills, and maintain it in the same change:

- Write each concept with its canonical term. When the text uses a word listed under `_Evitar_`, replace it with the term.
- When the text introduces a concept the glossary lacks, add the entry in the same change, in the file's format: bold term, one or two sentences on what it is, and `_Evitar_` with the rejected synonyms.
- Terms that come from English sources or tools stay in English; the exceptions are in the glossary itself (e.g. **Agente**).
- A `_Provisional_` term may change. When renaming it, change every occurrence in the repo in the same change and move the old name to `_Evitar_`.

App vocabulary (accounts, transactions, cards) goes in `GLOSSARY.md`, never in `GLOSARIO.md`.

## Workshop content

- Workshop material (theory, slides, exercises) is written in Spanish.
- `contenido/fuentes/<slug>.md` holds one summary per source (article, video or transcript): link, author, date, a summary in our own words, and the glossary terms it introduces. Quote at most short sentences; the full source stays outside the repo.
