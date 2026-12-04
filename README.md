# Tailspin Toys

Tailspin Toys is a crowdfunding platform for games with a developer theme. The project is a website for a fictional game crowd-funding company, built as a single [Astro](https://astro.build/) site (fully prerendered/static output) styled with [Tailwind CSS](https://tailwindcss.com/). Its data lives in a local SQLite database accessed through [Drizzle ORM](https://orm.drizzle.team/) and Node.js's built-in SQLite driver; pages query the database directly in frontmatter at build time, so there is no separate backend service.

## Architecture

- **Astro 7** — pages, layouts, components, and routing. `output: 'static'`, so the whole site is prerendered to HTML at build time.
- **Drizzle ORM + Node SQLite** — the data layer. The schema lives in `db/schema.ts`; data is seeded from `db/games.csv`. Migrations are managed with `drizzle-kit`.
- **Tailwind CSS v4** — styling via utility classes (dark theme).
- **Vitest** — unit tests for the data layer and pure transforms.
- **Playwright** — end-to-end tests run against the built static site.

Development commands are defined in `package.json`: npm runs Astro for the dev server, static build, and preview. The `predev` and `prebuild` npm hooks run the TypeScript database migration and seed tasks in `db/`, writing to the gitignored `tailspin.db` file.

## Using this template

This repository is a GitHub template. When you create a new repository from it, a one-time **Bootstrap template issues** workflow (`.github/workflows/bootstrap-issues.yml`) runs automatically on the first push to `main` and opens a set of starter issues describing suggested first features. Each issue is defined by a Markdown file in `.github/bootstrap-issues/` — the first heading becomes the issue title and the remaining content becomes the body — so you can edit, add, or remove files there to control which issues are created.

The workflow only runs on repositories created from the template (the `if: ${{ !github.event.repository.is_template }}` guard skips the template itself), and after creating the issues it removes itself and the `.github/bootstrap-issues/` folder in a cleanup commit so it never runs again.

## Weekly workshop PR triage

The [weekly cloud workflow](.github/workflows/weekly-workshop-triage.md) runs every Monday at 08:00 UTC and supports manual dispatch. It reads outside-contributor PRs as untrusted data, with read access scoped to this repository and the [workshop curriculum](https://github.com/github-samples/copilot-workshops). It can only close clearly misplaced workshop PRs with an explanation or add `needs-maintainer-screening` for human review. Maintainer and bot PRs are exempt; issues are not triaged. Threat detection remains enabled. The triager never approves or merges PRs.

## Getting started

Install dependencies once with [Node.js LTS](https://nodejs.org/), version 22.23.4 or later:

```bash
npm ci
npx playwright install chromium   # only needed to run the E2E tests
```

### npm registry

Cloud dependency installation uses [public npm](https://registry.npmjs.org/). GitHub Actions and Copilot setup set `NPM_CONFIG_REGISTRY` to public npm. Committed lockfiles must contain only public npm tarball URLs; CI rejects other tarball origins.

## Launch the site

```bash
npm run dev
```

`predev` migrates and seeds the local database first. Then navigate to the [website](http://localhost:4321) to see the site!

To preview a production build instead:

```bash
npm run build      # prebuild migrates + seeds, then builds the static site
npm run preview
```

## Database

The SQLite database is built from `db/games.csv` — there is no live data to migrate.

The legacy `@esbuild-kit/core-utils` dependency used by `drizzle-kit` is scoped to patched `esbuild` 0.25.12 through [`package.json`](package.json). Other esbuild consumers keep their own dependency ranges.

```bash
npm run db:generate   # generate a migration after editing db/schema.ts
npm run db:migrate    # apply migrations
npm run db:seed       # seed from games.csv (idempotent)
npm run db:setup      # migrate + seed (run automatically by predev/prebuild)
npm run db:export     # write the seeded catalog to db/catalog.json
```

> [!NOTE]
> Seeding is idempotent — it skips games that already exist (matched by title) rather than reconciling changed rows. CI always starts from a clean database, so it reflects `games.csv` exactly. Locally, if you edit or remove rows in `games.csv`, delete `tailspin.db` and re-run `npm run db:setup` to fully regenerate.

## Running tests

```bash
npm run test:unit   # Vitest unit tests (transforms + data-access helpers)
npm run test:e2e    # Playwright E2E tests (builds + previews the static site first)
```

CI runs the E2E suite in the official Playwright container, with its image tag derived from the exact `@playwright/test` version in `package-lock.json` so the preinstalled browsers match the test runner.

## Linting

The frontend uses ESLint to enforce code quality across TypeScript and Astro files. Run it with:

```bash
npm run lint
```

ESLint is also run automatically in CI on pull requests to `main`.

## Type checking

The project runs on **TypeScript 7** (the native Go compiler, `tsgo`) for type checking, adopted side-by-side via the [`@typescript/native-preview`](https://www.npmjs.com/package/@typescript/native-preview) package. The classic `typescript` package is intentionally kept at v6 so ESLint + `typescript-eslint` and `astro check` keep working unchanged — TypeScript 7's programmatic API isn't ready for those tools yet.

```bash
npm run typecheck        # tsgo (TS 7) type-checks the pure TypeScript (db/, src/lib/, src/types/, configs, tests)
npm run typecheck:astro  # astro sync + astro check type-check .astro files (on the classic TypeScript package)
npm run typecheck:all    # both of the above
```

`tsgo` runs against [`tsconfig.tsgo.json`](tsconfig.tsgo.json), a scoped config that excludes `.astro` files (which the native compiler doesn't understand). Type checking runs automatically in CI on pull requests to `main`.

> [!NOTE]
> The native compiler is used only for type checking (`--noEmit`); the site is still built by `astro build` (Vite/esbuild). The classic `typescript` package stays on v6 until `typescript-eslint` and `@astrojs/check` support the native API (~TS 7.1); a Dependabot `ignore` in `.github/dependabot.yml` holds the classic `typescript@7` bump until then.

## Software factory

Four GitHub Actions workflows run GitHub Copilot CLI against issues and pull requests, triggered by labels:

| Label | Workflow | What it does |
| --- | --- | --- |
| `agent:explore` (issue) | `agent-explore.yml` | Reads every open `agent:explore` issue as a batch, closes duplicates, comments findings, and moves easy calls to `agent:implement` |
| `agent:implement` (issue) | `agent-implement.yml` | Builds the ticket on a branch and opens a draft PR labelled `agent:review` |
| `agent:review` (PR) | `agent-review.yml` | Reviews against `CODING_STANDARDS.md` and the ticket, commits fixes, and leaves inline comments for decisions |
| `agent:implement-spec` (issue) | `agent-implement-spec.yml` | Splits a spec into a queue of tickets and builds them one by one (also runs every 15 minutes) |

The agent scripts and prompts live in [`.sandcastle/agent-workflows/`](.sandcastle/agent-workflows/), and the skills they use in [`.agents/skills/`](.agents/skills/). Agents commit through a husky pre-commit hook that runs `npm run check`.

**Feedback button (dev only).** Under `npm run dev`, a *Send feedback* button files an issue on `origin`'s GitHub repo with your own `gh` login, labelled `agent:explore` so the explore agent picks it up. It needs `gh auth login`. The endpoint is a Vite dev-server middleware (`src/lib/feedback-dev-server.ts`): it is not part of `npm run build`, accepts requests only from localhost on the dev server's own origin, and allows one issue every 10 seconds.

The agent jobs grant the built-in `GITHUB_TOKEN` the `copilot-requests: write` permission for Copilot inference; no Copilot token secret is needed. In a personally owned repository, usage is billed to the repository owner's Copilot seat.

Setup, under **Settings → Secrets and variables → Actions**:

- `FACTORY_PAT`: a fine-grained personal access token for this repository with Issues, Pull requests, Contents, Workflows and Actions set to read/write.

## License 

This project is licensed under the terms of the MIT open source license. Please refer to the [LICENSE](./LICENSE) for the full terms.

## Maintainers 

You can find the list of maintainers in [CODEOWNERS](./.github/CODEOWNERS).

## Support

This project is provided as-is, and may be updated over time. If you have questions, please open an issue.

## Disclaimer

This app is not intended for use in a production environment, nor is it built as an example of what a production app should look like.
