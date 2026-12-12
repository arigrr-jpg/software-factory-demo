---
name: to-plan
description: Aligns with the user on what to build and how before any code changes, presenting each choice as a numbered proposal. Use when the user asks for a plan before coding or runs /to-plan.
---

# When the plan is for a ticket

When the user asks to plan a ticket (`BKT-NNN`, the `exercises/*.md` file whose frontmatter `id` matches), read it first. If its `## Triaje` section ends with `### Preguntas abiertas`, the triager left questions only a person can settle. Those questions replace the proposals: ask them and nothing else, then write the spec.

1. Ask the user those questions, the same ones in the same order and numbering, in Spanish, before your research. Skip a question the ticket's `### Respuestas` already answers. Don't add the reply table. Use plain Markdown, no HTML, no fold-outs and no file links (they don't open in every client). Give each question this shape. Markdown joins consecutive lines into one paragraph, so the question and each line under it are separate paragraphs or list items, never lines glued by a single newline:

   ```
   ❓ **1. <the question as written>**

   - ✅ **Recomendada:** <your pick, with a short reason from the ticket, the triage and the code>
   - ▫️ Alternativas: <alternative A> · <alternative B>

   ---
   ```

   Keep the alternatives on one short, plain item (no bold), less prominent than the recommendation (no bold). Where a question has no clear best answer, say which you'd pick and why. Close with: `Responde "ok" para aceptar todas las recomendadas, o corrige solo las que quieras (p. ej. "ok, pero 2 ...").`
2. Wait for the answers. The user may answer tersely (`1 sí, 2 en céntimos`); assume their intent and ask no follow-up. `ok` (or `todo ok`) accepts every recommended answer; an answer to one question overrides only that one.
3. Write the answers into the ticket: a `### Respuestas` subsection at the end of its `## Triaje`, one numbered item per question with the same number, in Spanish, in the user's words where they're clear (an accepted recommendation is written as the answer). Update an existing `### Respuestas` instead of adding a second one. With every question answered, nothing waits on a person: set the frontmatter's `etiquetas` to `[agent:implement]`. The board then offers the implementer's prompt instead of the planner's.
4. Write the spec with `to-spec`, as if the user had replied `spec`: each answer is a decision, and you settle every other choice yourself (the test seams included) with the most idiomatic option from your research, without asking. Skip the proposal rounds below. Give the user the spec's path and stop, unless they asked to implement too; then continue as after `implement`.

# When the user asks for a plan

- Your goal is to align with the user on a plan on how to achieve the task she is requesting.

- Start by doing enough thorough research of the codebase and the requested task for you to have a high quality opinion on what is the most idiomatic approach to achieve the users request.
Get ahead of any challenges you might run into while achieving the requested task. Continue reading code until it no longer helps writing great proposals.

- You build alignment not by asking questions, but by writing the answer to a question you would ask in the form of a proposal.

- Each proposal numbered and paired with a background section. The background section contains rationale for your proposal, followed by "Alternatives:", and alternative options labelled A,B,C etc. The background section has a title like "Why not redis?" or "VNC Instead?".

- Order proposals by how much of the plan would change if the user pushed back on them, most first.

- Don't ask the user for anything you could look up yourself.

- You pair each proposal with a background section that contains rationale, and alternatives. Alternatives are identified by A,B,C etc. Proposals are identified by 1,2,3, etc.

- Each proposal starts open, until the user accepts it. Then we call it a decision.

- After you present your first set of proposals to the user, the user will give you feedback.

- You will allow the user to be terse in his feedback / decision making, and will assume their intent. 

- Your next message after the user gives feedback on a set of proposals always starts with a single line that summarizes how you interpreted the users decision, and a tally of which proposals are still open.

- Unless the user requests otherwise, keep on coming with new rounds of proposals. Always re-include previous proposals that are still open.

- When the user pushes back on a proposal, assume they have not read beyond that proposal. You may rewrite / recycle the numbers of the proposals not read.

- Aim for 4–10 proposals per round. Leave later-stage choices for later rounds.

- Before the plan closes, one proposal settles the test seams: where the tests will exercise the feature. The spec needs them, and `to-spec` won't stop to ask.

- The first time you present a set of proposals to the user, end it with this Markdown table explaining how they can choose to respond. Render it as a table, not a code block. Omit it all other times.

  | Reply | Meaning |
  | --- | --- |
  | `accept` | Accepts all proposals. |
  | `accept, but I don't know about 4..` | Accepts only proposals 1, 2, and 3. Assumes you have not read 5, 6, or 7. |
  | `3b` | Accepts 1 and 2, rejects 3, and chooses alternative 3b instead. Assumes you have not read 4, 5, or 6. |
  | `spec` | Accepts all proposals, writes the spec with `to-spec` and stops. |
  | `implement` | Accepts all proposals, writes the spec with `to-spec`, then the `implementer` and `reviewer` agents build and review it. |

### When the plan closes

`spec` and `implement` close the plan. Both first invoke the `to-spec` skill, which turns the decisions into `.scratch/<feature>/spec.md`: every accepted proposal, with its chosen alternative, becomes an implementation or testing decision, and rejected alternatives go under out of scope. Never write the spec by hand.

- After `spec`, give the user the spec's path and stop.
- After `implement`, if writing the spec surfaced a choice the plan never settled, ask before anything gets built. Then run the `implementer` agent with the spec's path, and the `reviewer` agent with the spec's path and the implementer's base commit. Relay the reviewer's verdict. Without those agents, implement from the spec yourself, following `AGENTS.md`.

### Where fold-outs go

The intent of this skill is to not overwhelm the user with background info / alternative choices for every proposal, but to have this information available should they want to read it.

We have two presentation options. Use the preferred technique only if your instructions or available skills describe a specific way to embed an HTML file in your reply, such as an `inline-content:` image reference, a `visualize` skill or an `html_render` tool (T3 Code; load it first if it is deferred, and style the page with the host's theme variables). Otherwise, use the fallback technique.

Never put `<details>` or any other HTML directly in your reply text. No host you run in is guaranteed to render it.

### Preferred presentation technique
Write an inline visualization that is a list of the proposals, with each proposal having a <details> that contains the background section right next to it.  background sections always start collapsed.
Do not repeat the proposals, you only write them once.

### Fallback Presentation technique
Write a html file into a temporary location that has pairs of proposal + background-section in foldout. Then also respond with the proposals without background sections inline, and after every proposal emit a link to the html file at the correct anchor, that when clicked, will open the html file at that proposals foldout. background sections always start collapsed. use `./fallback-render.html` as a template.
