# 3. Structured agent output through a second pass over the same session

Status: accepted

## Context

Each factory workflow needs a typed answer from its agent run (a plan, a ticket queue, review findings) that the following workflow steps can act on. Asking for it in the work prompt makes the agent format the answer while it is still working, and it may forget or break the format after a long run.

## Decision

`runWithExtraction` (`.sandcastle/agent-workflows/shared/run-with-extraction.ts`) runs two passes over one session. The first does the work with the whole toolset. The second resumes that session and asks only for the structured output, so the answer is extracted from everything the first run read. The second pass uses `Output`'s `maxRetries` (default 2: three attempts), which resumes the extraction session and feeds back the validation error so the agent re-emits a corrected tag.

The extraction prompt (`shared/extraction-prompt.ts`) prints the zod schema as JSON Schema, descriptions included, so the zod schema is the one place the shape of the answer is written down.

Agents that cannot resume a session (a custom provider without session storage; every built-in agent can) get a single pass with the extraction instructions appended to the work prompt and no retries. A `promptFile` is copied with the instructions appended, so `promptArgs` substitution still applies to it.

## Alternatives rejected

- **One pass, output instructions in the work prompt**: kept only as the fallback above, for the reasons in Context.
- **A hand-written JSON Schema or example next to the prompt**: a second copy of the shape that drifts from the zod schema the scripts validate with.
