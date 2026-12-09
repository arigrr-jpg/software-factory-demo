# 2. Factory agents commit; workflow steps publish

Status: accepted

## Context

The factory's scripts in `.sandcastle/agent-workflows/` run one Copilot agent (`copilotAgent` in `shared/common.ts`) inside a GitHub Actions job. The agent reads the repo, edits files and decides what to do; something then has to push branches, open pull requests, file issues and post review comments.

## Decision

The agent holds only a `GITHUB_TOKEN` scoped to Copilot Requests and read-only repository access. It edits files and commits them itself, so the repo's pre-commit hook (`npm run check`) runs on its work and it has to fix whatever the hook rejects. Everything that writes to GitHub happens in the workflow steps after the script, where a reviewer can read it:

- `implement/implement.ts`, `implement-spec/build.ts`: the agent commits; the workflow pushes and opens the PR.
- `implement-spec/decompose.ts`: the agent writes tickets, not code; the workflow creates one issue per ticket, in `position` order, and the chain works through them one at a time.
- `explore/explore.ts`: the agent hands back a plan; the apply job in `agent-explore.yml` checks the whole plan, then does what it says, branching on `tag`.
- `review/review.ts`: the agent fixes and commits, writes the verdict file and hands back the findings it left. The script lists those findings in the verdict and writes `review-comments.json`, the body for `POST /repos/{owner}/{repo}/pulls/{n}/reviews`. The workflow pushes, posts the verdict and the inline comments, and marks the PR ready. Inline comments go on the diff after the agent's commits, and only on lines inside its hunks: GitHub rejects a whole review if one comment falls outside them, so those findings go in full in the verdict instead. With no verdict file, the script writes one without a `## Standards:` heading, so the workflow leaves the PR a draft.

## Alternatives rejected

- **The agent pushes and opens PRs with a write token**: fewer workflow steps, but a prompt injection in an issue or a diff could use the token, and what reaches GitHub would hide inside the agent's run instead of in the workflow file.
- **The workflow commits for the agent**: the pre-commit hook would reject work the agent can no longer fix.
