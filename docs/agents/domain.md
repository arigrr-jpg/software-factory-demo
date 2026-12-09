# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase. Single-context repo.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root: the app's vocabulary (accounts, transactions, cards, savings goals).
- **`CODING_STANDARDS.md`** at the repo root.
- **`docs/adr/`**, if it exists: ADRs that touch the area you're about to work in.

If any of these files don't exist, proceed silently.

`GLOSARIO.md` is the workshop's vocabulary, not the app's: don't use it for specs about BKT Bank.

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a spec, a test name), use the term as defined in `GLOSSARY.md`. Don't drift to synonyms the glossary avoids.

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding it.
