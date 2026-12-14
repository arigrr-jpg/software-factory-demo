---
name: workshop-help
description: "Takes a participant who got lost to the start of any step of the exercises: saves their uncommitted work, fetches the solution tags, creates the branch paso/<step> from the tag the step starts from, and gives the prompt to run next. Use when someone is lost, wants to jump to or restart a step (\"quiero empezar el 02-implementer\"), or runs /workshop-help."
---

Put the repo at the start of the step the person asks for, on a branch of their own, and tell them what to run next. Answer in Spanish. Run git from the repo root and `npm` from `app/`.

## 1. Pick the step

Each step starts where the step before it ended, in the solution branch `solucion`:

| Step | Starts from | Then run |
|---|---|---|
| `01-triaje` | `main` | `Usa el agente triager para hacer el triaje del Backlog` |
| `02-implementer` | `solucion/01-triaje` | `Usa el agente implementer para implementar el ticket BKT-102` |
| `02-reviewer` | `solucion/02-implementer` | `Usa el agente reviewer para revisar el ticket BKT-102` |
| `03-planner` | `solucion/02-reviewer` | `Usa el agente planner para planificar el ticket BKT-103` |
| `03-implementer` | `solucion/03-planner` | `Usa el agente implementer para implementar la spec .scratch/huchas-de-ahorro/spec.md` |
| `03-reviewer` | `solucion/03-implementer` | `Usa el agente reviewer para revisar el ticket BKT-103` |
| `04` | `solucion/03-reviewer` | the two runs of BKT-104, each in its own session (see 4) |

Match what the person wrote to one row: `02-implementer`, «el implementer del ejercicio 2», «empezar el ejercicio 3» (its first step, `03-planner`). `04-implementer` and `04-goal` are both `04`. With no step, or one you can't match, show the table's first two columns and ask which step; change nothing until they answer.

## 2. Save their work

If `git status --porcelain` shows anything, run `git stash push -u -m "workshop-help: antes de <step>"` and tell them their changes are in the stash (`git stash list`, `git stash pop` to get them back). Never discard, reset or clean anything.

## 3. Switch

1. `git fetch origin --tags --force`, so a tag moved since they cloned is up to date. If it fails (no network), go on with the local tags and say so; if the tag is missing locally too, stop and say they need network.
2. `git switch -c paso/<step> <starts from>`. For `01-triaje`, start from `origin/main`.
3. If `paso/<step>` already exists, ask whether to replace it (`git switch -C`, its commits are lost unless another branch has them) or use `paso/<step>-2` (the next free number). Wait for the answer.

Check that `git log -1 --oneline` is the tag's commit.

## 4. Exercise 4

Its two runs leave from the root's branch, and `/workshop-compare` compares them against it, so the root stays on `paso/04`. If `../bkt-104-implementer` or `../bkt-104-goal` already exist (`git worktree list`), say so and give `git worktree remove --force <path>` to clear each one; don't remove them yourself, they may hold the person's run.

The next prompts are the board's two for BKT-104, each in a new session:

- `En un worktree nuevo, ../bkt-104-implementer, usa el agente implementer para implementar el ticket BKT-104`
- `/goal en un worktree nuevo, ../bkt-104-goal, implementa el ticket BKT-104`

and, when both finish, `/workshop-compare`.

## 5. Answer

Reply with this block inside a code fence, filled in, and nothing before it:

```
✅ Listo para empezar <step>

   Rama        paso/<step>  (desde <starts from>)
   Tus cambios <guardados en el stash | no había>

   Siguiente, en una sesión nueva del agente:
   <the prompt, or the two prompts of exercise 4>
```

After the block, one line: if `npx astro dev status` (in `app/`) shows a dev server running, restart it with `npx astro dev stop` and `npm run dev` so the database is seeded from this step's data; else, start it with `npm run dev`. The board at `/tablero` shows the ticket in its column.
