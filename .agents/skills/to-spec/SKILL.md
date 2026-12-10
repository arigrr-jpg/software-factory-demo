---
name: to-spec
description: Turns the current conversation, usually a plan closed with to-plan, into a spec written in Spanish at `.scratch/<feature>/spec.md`. Use when the user asks for a spec or runs /to-spec, and when to-plan's `spec` or `implement` reply closes a plan.
---

<!-- Adapted from Matt Pocock's `to-spec` skill (mattpocock-skills, MIT, see LICENSE). -->

Synthesize what the conversation already settled into a spec. Do NOT interview the user.

## Process

1. Explore the repo if you haven't already. Use the vocabulary in the app's `GLOSSARY.md` (under `app/` in the workshop repo): in the spec, write each term in its Spanish UI form (the one in brackets).

2. Settle the test seams: the points where tests will exercise the feature. Prefer existing seams, and the highest one possible; the fewer, the better. If the plan's decisions already name the seams, use them without asking. If they don't, propose the seams in one message and wait for the user's answer. When invoked from to-plan's `implement`, pick the highest existing seam instead, and record it under "Decisiones de testing".

3. Write the spec with the template below to `.scratch/<feature-slug>/spec.md` (kebab-case slug, create the directory if needed). Overwrite an earlier spec of the same feature only after reading it. Don't publish it anywhere and add no labels: tell the user the path and stop, unless to-plan's `implement` invoked you, in which case return to to-plan.

## Language

Write the whole spec in Spanish, headings included. Code identifiers, file names and commands stay as they are in the code.

<spec-template>

# <Título de la funcionalidad>

## Problema

El problema que tiene la persona usuaria, desde su punto de vista.

## Solución

La solución, desde el punto de vista de la persona usuaria.

## Historias de usuario

Una lista numerada LARGA que cubra todos los aspectos de la funcionalidad, cada historia con este formato:

1. Como <actor>, quiero <funcionalidad>, para <beneficio>

<user-story-example>
1. Como cliente de banca móvil, quiero ver el saldo de mis cuentas, para decidir mejor en qué gasto
</user-story-example>

## Decisiones de implementación

Las decisiones tomadas: módulos que se crean o modifican y sus interfaces, decisiones de arquitectura, cambios de esquema, contratos de API e interacciones concretas. Cuando la spec viene de un plan de to-plan, cada decisión aceptada aparece aquí.

Sin rutas de fichero ni fragmentos de código: se quedan obsoletos enseguida. Excepción: si un prototipo produjo un fragmento que expresa una decisión con más precisión que la prosa (máquina de estados, esquema, forma de un tipo), inclúyelo recortado a lo esencial e indica que sale de un prototipo.

## Decisiones de testing

- Qué hace bueno a un test (probar comportamiento externo, no detalles de implementación).
- Las costuras (seams) acordadas y qué módulos se prueban en cada una.
- Tests parecidos que ya existen en el código y sirven de modelo.

## Fuera de alcance

Lo que esta spec deja fuera, incluidas las alternativas descartadas en el plan.

## Notas

Cualquier otra nota sobre la funcionalidad.

</spec-template>
