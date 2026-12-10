#!/usr/bin/env bash
# Exports this repo (committed HEAD) into the workshop repo's layout:
# the app goes under app/, the workshop content keeps its path, and
# workshop-overlay/ is copied on top for the files that differ.
#
# Usage: scripts/export-workshop.sh <path-to-workshop-repo>
#
# Only tracked files in the workshop repo are replaced, so node_modules and
# bktbank.db survive. docs/presentation/ lives only in the workshop repo and is
# never replaced. The result is staged, not committed: review it with
# `git diff --cached` and commit it yourself.
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "usage: scripts/export-workshop.sh <path-to-workshop-repo>" >&2
  exit 2
fi

src=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
target=$(git -C "$1" rev-parse --show-toplevel)

# App files: repo root here, app/ in the workshop.
app_paths=(
  astro.config.mjs db drizzle.config.ts e2e-tests eslint.config.js package.json package-lock.json
  GLOSSARY.md playwright.config.ts public src tsconfig.json tsconfig.tsgo.json vitest.config.ts
)
# Workshop content: same path in both repos.
root_paths=(contenido exercises GLOSARIO.md)

if [[ "$src" == "$target" ]]; then
  echo "The target is this repo; pass the workshop repo." >&2
  exit 1
fi
if [[ -n "$(git -C "$target" status --porcelain)" ]]; then
  echo "$target has uncommitted changes; commit or stash them first." >&2
  exit 1
fi
if [[ -n "$(git -C "$src" status --porcelain --untracked-files=no)" ]]; then
  echo "Warning: uncommitted changes here are not exported (exporting HEAD)." >&2
fi

sha=$(git -C "$src" rev-parse --short HEAD)

# The presentation is maintained in the workshop repo; keep it.
git -C "$target" rm -rq -- . ":(exclude)docs/presentation"
mkdir -p "$target/app"
git -C "$src" archive HEAD "${app_paths[@]}" | tar -x -C "$target/app"
git -C "$src" show HEAD:.gitignore > "$target/app/.gitignore"
git -C "$src" archive HEAD "${root_paths[@]}" | tar -x -C "$target"
git -C "$src" archive HEAD:workshop-overlay | tar -x -C "$target"

# husky hooks belong to the factory; app/ is not the workshop's git root.
node -e '
  const fs = require("node:fs");
  const file = process.argv[1];
  const pkg = JSON.parse(fs.readFileSync(file, "utf8"));
  delete pkg.scripts.prepare;
  fs.writeFileSync(file, JSON.stringify(pkg, null, 2) + "\n");
' "$target/app/package.json"

git -C "$target" add -A
git -C "$target" status --short
echo
echo "Staged in $target. Review with 'git diff --cached', then:"
echo "  git commit -m \"Sync from software-factory-demo@$sha\""
