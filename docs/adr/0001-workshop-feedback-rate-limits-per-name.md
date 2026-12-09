# 1. Rate-limit workshop feedback per name, per function instance

Status: accepted

## Context

The workshop's "Proponer cambio" form posts to the Vercel Function `api/feedback.ts`, which files GitHub issues with a server-side token. Participants have no GitHub account: a shared workshop code stands in for a login, and they type their name. The limits must stop a runaway participant or a leaked code from flooding the repo with issues.

## Decision

`createPerNameRateLimiter` in `src/lib/workshop-feedback.ts` keys the limits on the typed name (case-insensitive) plus a global cap: one issue every 30 s and five an hour per name, sixty an hour in total, and codes locked for ten minutes after thirty wrong ones. State lives in memory, per function instance: best effort, not global.

## Alternatives rejected

- **Per IP**: the whole room shares one public IP behind the venue's NAT, so a per-IP limit would block every participant after the first few proposals.
- **Shared store (Vercel KV, Redis)**: exact global limits, but an extra service and secret to run for a one-day workshop. The global cap and the code lock already bound the damage of one instance.
