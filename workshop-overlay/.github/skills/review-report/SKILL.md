---
name: review-report
description: "Turns a reviewer's verdict into a one-page HTML report (verdicts, fixes, before and after screenshots, the decisions left) and opens it in the browser. Use at the end of a review, when the reviewer has written its verdict, or when someone asks to see a review as a page or runs /review-report."
---

Show a finished review as one page a person can read in a minute. Write it in Spanish. Change nothing in the repo: the only file you write is the report, in `.scratch/`, which git ignores.

## 1. Gather the review

The review is the verdict in the conversation, with its five sections: Standards, Spec, Door, Evidence and Decisions for the person. If there is none, stop and say the reviewer has to run first. Don't review again and don't add findings: the page shows the verdict as it was written.

From git, read only what places it: the branch (`git branch --show-current`), the fixed point the review used (or `git merge-base main HEAD`), `git log --format='%h %s' <fixed-point>..HEAD` and `git diff --shortstat <fixed-point>..HEAD`.

## 2. Write the report

Write one self-contained file: `.scratch/revision-<id>.html` for a ticket (`BKT-NNN`), or `.scratch/<feature>/revision.html` for a spec, beside its `spec.md`. Inline CSS, no scripts, no fonts or libraries from the network, readable in light mode at 1440 px wide without scrolling sideways.

In this order:

1. **Cabecera**: the ticket's id and title, or the spec's path; the branch; the fixed point; how many commits and the shortstat.
2. **Veredicto**: three badges, Standards, Spec and Door, each with its one line of reasoning. PASS and TWO-WAY in green (`#047857` on white), CHANGES REQUESTED in red (`#be123c`), ONE-WAY in amber (`#b45309`).
3. **Lo que arregló el reviewer**: a table, one row per fix, worst first: its commit hash, the axis (Standards or Spec), the rule it cites and the file. If there is none, one line saying so.
4. **Evidencia**: the before (the screenshots the ticket's `## Triaje` embeds, from `app/public/evidencia/`) and the after (`app/public/evidencia/<id>-despues.png`, or `despues.png` beside the spec) side by side, each with its caption. Link the images by a path relative to the report's folder, so the page shows them without copying them; check each file exists and leave out the ones that don't. When the change doesn't show in the UI, the Evidence line from the verdict instead.
5. **Decisiones para ti**: the part that asks something of the reader, framed in orange `#f97316`: one card per decision, with its `file:line` in monospace and the decision it needs. A one-way door is one of them. When there is none, say the review leaves nothing to decide and the ticket goes to `done`.

Use the app's look: white cards with a thin border, a system sans-serif font, monospace for paths and hashes, paths in `#c2410c`, which keeps WCAG AA contrast on white.

## 3. Open it and answer

Open the file in the default browser: `open` on macOS, `xdg-open` on Linux, `start ""` on Windows. If that fails, as in CI or a container without a display, it isn't an error: give the path.

Then give the report's path in the chat, under the verdict.
