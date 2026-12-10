---
id: BKT-104
tipo: chore
temas: [lint, outer-loop]
estado: todo
etiquetas: [needs-a-human]
---

# Quitar los comentarios del código

El código tiene más de 200 líneas de comentarios en `src/`, `db/`, `api/`, `scripts/` y `.sandcastle/`. Algunos repiten lo que ya dice el código y otros se han quedado desactualizados, pero hay otros que guardan información que no está en ningún otro sitio. Queremos un código sin comentarios, con esa información en el sitio que le toca, y una regla de lint que impida que vuelvan.

**Dónde va cada comentario**

| Qué dice el comentario | Destino |
|---|---|
| Repite el código | Se borra |
| Una intención que cabe en el código | Un nombre, una función extraída o un tipo (p. ej. un tipo `Cents` en vez de «importe en céntimos») |
| Un comportamiento esperado | Un test cuyo nombre lo dice |
| Vocabulario del dominio de la app | `GLOSSARY.md` |
| Una decisión con alternativas descartadas | Un ADR en `docs/adr/` |
| Una regla para quien escribe código | `CODING_STANDARDS.md` o `.github/instructions/` |
| Configuración y entorno | README |
| Por qué cambió algo | El mensaje de commit |
| Un apaño o algo pendiente | Un issue |

`AGENTS.md` no es destino: se carga en cada sesión y solo debe apuntar a dónde están las cosas.

**Criterios**
- Una regla de ESLint local en `eslint.config.js` prohíbe los comentarios en `.ts`, `.astro` y `.mjs`, salvo directivas: `eslint-disable`, `@ts-expect-error`, referencias `///` y shebangs.
- Los workflows de `.github/workflows/` quedan fuera: sus comentarios son la documentación que pide `AGENTS.md`.
- La tabla de arriba queda en `CODING_STANDARDS.md`.
- La pull request lista cada comentario como *borrado* o *movido → destino*.
- `npm run check`, `npm run build` y `npm run test:e2e` pasan.

## Triaje

**Veredicto: `needs-a-human`.** El cambio es grande y repartir cada comentario exige decisiones de criterio.

**Las afirmaciones se sostienen en lo esencial.** Hay unas 166 líneas con comentarios en 38 ficheros de `src/`, `db/`, `api/`, `scripts/` y `.sandcastle/` (p. ej. `src/lib/money.ts:1,6-9,14`, `src/lib/insights.ts:3,7-9`), muchas son JSDoc. Hay que confirmar la cifra «más de 200» con un recuento definitivo. `eslint.config.js` no tiene ninguna regla de comentarios, y `docs/adr/` no existe.

**Radio de impacto.** Casi todos los ficheros `.ts`, `.astro` y `.mjs`; una regla local nueva en `eslint.config.js`; `CODING_STANDARDS.md`; posibles `docs/adr/` nuevos, entradas en `GLOSSARY.md` y README, y tests nuevos. Sin esquema ni migración. Es un cambio de alcance amplio, aunque reversible.

**Puerta de doble sentido**, pero con muchas decisiones subjetivas (qué comentario es «intención que cabe en el código» frente a un ADR). Los JSDoc de `src/lib/` también los lee `astro check`/IDE como documentación.

### Preguntas abiertas

1. ¿Los JSDoc (`/** ... */`) de las funciones públicas cuentan como comentarios a quitar, o solo los `//`?
2. ¿Se crea `docs/adr/` con su formato (plantilla, numeración) para las decisiones con alternativas descartadas?
3. ¿Qué hacemos con los apaños o pendientes: se abre un issue por cada uno o se descartan?
4. ¿Se parte en varias pull requests (regla + `src/lib`, `db`, `api`/`scripts`/`.sandcastle`) o va todo en una?
5. ¿Las directivas permitidas incluyen alguna más (p. ej. `@vitest-environment`, `prettier-ignore`, comentarios en los `.astro` de HTML)?
