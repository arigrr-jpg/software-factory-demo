---
name: workshop-install
description: "Installs everything the workshop needs and starts BKT Bank: checks Node, installs the app's dependencies and the e2e browser, starts the dev server in the background and answers with the URLs of the app and the board. Use when someone asks to install, set up or start the project, or runs /workshop-install."
---

Get BKT Bank running on this machine and tell the person where to open it. Answer in Spanish. Run every `npm` and `npx` command from `app/`. Don't edit any tracked file.

Judge each command by its exit code, not by its output, and don't pipe a command into `tail` or `head` when you need its exit code. npm prints warnings such as `Unknown user config` or `install scripts not yet covered by allowScripts`; they are harmless.

## 1. Check the machine

`node --version` must be 22.13 or later, and `npm --version` must answer. If not, stop: say which version you found and that they need Node 22.13 or later from nodejs.org. Don't install Node yourself.

`npx astro dev status` tells whether this checkout already has a dev server running. If it does, stop it with `npx astro dev stop` before installing: `npm ci` replaces `node_modules/` under it.

## 2. Install

1. `npm ci`. If it exits with an error, stop and show the last lines of its output.
2. `npx playwright install chromium`, the browser the e2e tests use. If it fails (a proxy or a blocked download is common on corporate networks), keep going and report it as a warning: the app works without it, only `npm run test:e2e` needs it.

## 3. Start the dev server

Run `npm run dev`. `predev` migrates and seeds the database first, then Astro starts the server in the background on its own and the command returns. It prints `Dev server running at http://localhost:<port>`: take the port from there, or from `npx astro dev status`. Astro moves to the next free port when 4321 is taken.

Check that `http://localhost:<port>/` and `http://localhost:<port>/tablero` both answer 200, retrying for up to a minute. If they don't, stop and show the end of `npx astro dev logs`.

## 4. Answer

Reply with this block inside a code fence, filled in, and nothing before it:

```
✅ BKT Bank está en marcha

   App       http://localhost:<port>
   Tablero   http://localhost:<port>/tablero

   ✓ Node <version>
   ✓ Dependencias instaladas
   ✓ Base de datos migrada y con datos de ejemplo
   ✓ Navegador para los tests e2e

   El servidor sigue en segundo plano. Para pararlo: npx astro dev stop (en app/), o pídemelo.
```

If the browser download failed, its line is `⚠ Navegador para los tests e2e: <the reason in a few words>` instead.

After the block, one line: open the board, where the tickets of the exercises are waiting in Backlog.
