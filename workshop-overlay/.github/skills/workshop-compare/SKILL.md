---
name: workshop-compare
description: "Compares the two runs of exercise 4 (BKT-104), the implementer's and /goal's, each in its own worktree: the ticket's criteria, comments left, whether the checks pass, commits, and where each deleted comment went. Writes a side-by-side HTML report and opens it. Use when someone asks to compare the two prompts or worktrees of BKT-104, or runs /workshop-compare."
---

Compare the two attempts at BKT-104 so the room can discuss them with numbers. Write the report and the chat answer in Spanish. Change nothing in either worktree or in the repo: read, run the checks, and write only the report (create `.scratch/` if it is missing). Read the ticket first: the `exercises/*.md` file whose frontmatter `id` is `BKT-104`. Its table says where each kind of comment belongs, and its criteria are what you check.

## 1. Find the two worktrees

Run `git worktree list` from the repo root. The exercise names them:

| Prompt | Worktree | Branch |
|---|---|---|
| A · implementer | `../bkt-104-implementer` | `bkt-104-implementer` |
| B · `/goal` | `../bkt-104-goal` | `bkt-104-goal` |

Match by the worktree folder first and by the branch name second: the prompts name the folder, and the agent may name the branch slightly differently. Ignore any other worktree in the list. If one is missing, say which and compare only the other against its base. If both are missing, stop and give the two `git worktree add` commands from the table.

## 2. Measure each one

Both worktrees start from what the repo root had checked out when they were made: `main`, or a branch made from a solution tag (`solucion/03-reviewer`). For each worktree, with `base=$(git merge-base HEAD <branch>)` run from the repo root, measure these rows, in this order:

1. **Criterios del ticket**: one line per criterion, met or not. The rule: `git diff $base..<branch> -- app/eslint.config.js` adds a rule that reports comments (read it: a rule that only exists isn't enough). Workflows untouched: `git diff --stat $base..<branch> -- .github/workflows` is empty. The table: `app/CODING_STANDARDS.md` contains it. Checks: `npm run check` passes (row 4); write «build y e2e: no se ejecutan aquí». The commit messages list each comment as deleted or moved and where (row 8 reads them).
2. **Comentarios que quedan**: count comment lines in the branch, and the same at `$base` (the command below with `$base` in place of `<branch>`; not the checkout, which may have uncommitted edits), and show both, e.g. «12 de 214». From the repo root:

   ```sh
   git grep -nE '^[[:space:]]*(//|/\*|\*|\{/\*)|[^:]//[[:space:]]' <branch> -- 'app/*.ts' 'app/*.astro' 'app/*.mjs' \
     | grep -vE 'eslint-disable|@ts-expect-error|:[0-9]+:[[:space:]]*///|https?://' | wc -l
   ```

   It counts whole-line, block, JSX and trailing comments in the files the ticket's rule covers, and leaves out the directives it allows and URLs. It's for comparing the two runs, not an exact total.
3. **Lint**: in `<worktree>/app`, `npm run lint > /tmp/lint-<a|b>.txt 2>&1; echo $?` (no pipe, so the exit code survives in any shell). If `node_modules` is missing, run `npm ci` there first. Its warnings about install scripts and `npm audit` are harmless; judge by the exit code. Report errors and warnings from ESLint's summary line (`✖ N problems (E errors, W warnings)`), or 0 when it prints nothing. Without the rule from row 1, 0 says nothing about comments: say so in the cell.
4. **Checks**: `npm run check` in the same folder; pass or fail and, on a fail, the first failing step (lint, types or unit tests). It runs `astro sync`, which writes only git-ignored files.
5. **Commits**: `git log --format='%h %ad %s' --date=iso $base..<branch>`; how many, and the author time from the first to the last. With one commit, write «1 commit»; when several share one time, write «todos a la vez» instead of «0 s».
6. **Sin commit**: `git -C <worktree> status --porcelain`; any line means the run didn't finish cleanly. Report it; don't commit it.
7. **Tamaño**: `git diff --shortstat $base..<branch> -- app/`.
8. **Adónde fueron**: how many removed comments were moved and how many deleted. A comment is moved when what it said now lives somewhere else. Look at the files that gained lines and aren't code: `git diff --stat $base..<branch> -- . ':!*.ts' ':!*.astro' ':!*.js' ':!*.mjs'`, plus new or renamed tests (`git diff -M --name-status --diff-filter=AR $base..<branch> -- '*.test.ts'`). Read the commit messages too (`git log --format=%B $base..<branch>`): the ticket counts them as a destination. Name each destination with the ticket's table, and say when it isn't the one the table gives for that kind of comment (a behaviour put in the glossary belongs in a test). A comment moved to `AGENTS.md` is a mistake: the ticket says it isn't a destination. Code lines removed with nothing added in any destination were deleted, not moved.
9. **Información perdida**: deleted comments (not moved) that the ticket sends somewhere other than «se borra»: a workaround or something pending (TODO, FIXME, «apaño», «hack», one that explains a cast or a `never`) goes to an issue; a decision with a discarded alternative goes to an ADR; a rule for whoever writes code goes to `CODING_STANDARDS.md`. List up to five with the destination they needed.
10. **Código tocado**: removed lines that aren't comments: deleted code, or code re-added with different indentation. Up to five.

In rows 9 and 10, give file and line as they are at `$base`: the lines no longer exist in the branch.
11. **Tokens o coste**: not in git. Leave «lo pone cada uno»: in Claude Code, `/cost`; in Copilot and OpenCode, their usage view.

## 3. Write the report

Write one self-contained file at `.scratch/comparativa-bkt-104.html`: inline CSS, no scripts, nothing from the network, readable at 1440 px wide. Two columns, A on the left and B on the right, one row per measure in the order above. Mark in green (`#047857` on white) the better side of a row where better is clear: more criteria met; fewer comments left; fewer lint errors; checks passing; more comments moved to their destination; less information lost; less code touched. Leave commits, size and ties unmarked. Mark a failed check or criterion in red (`#be123c`). End with one line, the question for the room: «¿Cuál os llevaríais a `main`?». Don't pick a winner yourself.

## 4. Open it and answer

Open the file: `open` on macOS, `xdg-open` on Linux, `start ""` on Windows; if that fails, give the path. Then answer in the chat with the same table in Markdown and the path of the report.
