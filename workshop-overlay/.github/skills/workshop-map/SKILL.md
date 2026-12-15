---
name: workshop-map
description: "Explains this repo's structure visually: writes a one-page HTML map of where the app, the tickets, the agents and the skills live, and opens it in the browser. Use when someone asks to explain the project, its structure or where to find things, or runs /workshop-map."
---

Explain this repo to someone who has never opened it, in one page they can read in two minutes. Write it in Spanish. Change nothing in the repo: the only file you write is the map (create `.scratch/` if it is missing).

## 1. Look before you draw

Read the root `README.md` and `AGENTS.md`, then `app/AGENTS.md`. List the top-level folders (hidden ones too), `exercises/`, `.github/`, `.scratch/` if it exists, and two levels of `app/` (enough to see `src/pages/` and `src/lib/`). Every box in the map names a path that exists and a file you saw; never describe a folder from its name alone.

## 2. Write the map

Write a single self-contained file at `.scratch/mapa-del-proyecto.html`: inline CSS, no scripts, no fonts or libraries from the network, readable in light mode at 1440 px wide without scrolling sideways.

Group the repo into five zones, each a card with its path, one sentence on what lives there, the 2–4 files or folders that matter, and when you touch it:

- **La app**: `app/`, BKT Bank. Pages in `src/pages/`, data helpers in `src/lib/`, schema and seed in `db/`, tests beside the code and in `e2e-tests/`. Its own rules in `app/AGENTS.md`.
- **Los tickets**: `exercises/`, one file per ticket, the frontmatter as its state; the board at `/tablero` shows them.
- **Los agentes y las skills**: `.github/agents/` (who does each step), `.github/skills/` (how they do it), `.github/instructions/` (the rules per kind of file). `.claude/` and `.opencode/` hold symlinks to them, so every tool sees the same agents.
- **El contexto**: `AGENTS.md`, `GLOSARIO.md`, `app/GLOSSARY.md`: what every agent reads first.
- **El scratch**: `.scratch/`, ignored by git, so nothing in it reaches a commit. It is how the agents hand work to each other: the `planner` writes the spec to `.scratch/<feature>/spec.md`, and the `implementer` and the `reviewer` read it from there, because none of them sees another's conversation. Name the specs you find in it; if it is missing or empty, say the first `spec` reply to the `planner` creates it. Losing it loses the spec, not the code.

At the bottom, two short lines: the theory (`contenido/`, `docs/presentation/`), which the exercises don't touch; and, in grey, what nobody edits by hand: `app/node_modules/`, `app/dist/`, `app/test-results/`, and `app/bktbank.db`.

Use the app's look: white cards with a thin border, a system sans-serif font, monospace for paths. Orange `#f97316` for arrows and accents; paths in the darker `#c2410c`, which keeps WCAG AA contrast on white.

## 3. Open it and answer

Open the file in the default browser: `open` on macOS, `xdg-open` on Linux, `start ""` on Windows. If that fails, give the path.

Then reply in the chat with a short tree of the five zones (one comment per line) and the path of the map, so the answer stands on its own in a terminal.
