# Issue tracker: Local Markdown

Specs and issues for this repo live as markdown files in `.scratch/` (gitignored). Nothing is published to GitHub from a skill: a spec reaches GitHub when a person drops its `spec.md` into the "Proponer cambio" form of BKT Bank.

## Conventions

- One feature per directory: `.scratch/<feature-slug>/`
- The spec is `.scratch/<feature-slug>/spec.md`. Start it with a `# <title>` line: the form uses it as the issue title.
- Implementation issues are one file per ticket at `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01`, never a single combined tickets file
- Triage state is recorded as a `Status:` line near the top of each issue file
- Comments and conversation history append to the bottom of the file under a `## Comments` heading

## When a skill says "publish to the issue tracker"

Create a new file under `.scratch/<feature-slug>/` (creating the directory if needed). Skip any label step: there are no labels locally.

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path. The user will normally pass the path or the issue number directly.
