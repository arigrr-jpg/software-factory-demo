---
id: BKT-104
tipo: chore
temas: [lint, outer-loop]
estado: backlog
prompt: /goal implementa el ticket BKT-104 hasta que se cumplan todos sus criterios; ejecuta npm run lint y npm run check en app/ para comprobarlo
---

# Quitar los comentarios del código

El código de la app tiene cientos de líneas de comentarios en `src/` y `db/`. Algunos repiten lo que ya dice el código y otros se han quedado desactualizados, pero hay otros que guardan información que no está en ningún otro sitio. Queremos un código sin comentarios, con esa información en el sitio que le toca, y una regla de lint que impida que vuelvan, para todo el equipo.

Las rutas son relativas a la carpeta de la app, la que tiene `package.json`.

**Dónde va cada comentario**

| Qué dice el comentario | Destino |
|---|---|
| Repite el código | Se borra |
| Una intención que cabe en el código | Un nombre, una función extraída o un tipo (p. ej. un tipo `Cents` en vez de «importe en céntimos») |
| Un comportamiento esperado | Un test cuyo nombre lo dice |
| Vocabulario del dominio de la app | `GLOSSARY.md` |
| Una decisión con alternativas descartadas | Un ADR en `docs/adr/` |
| Una regla para quien escribe código | `CODING_STANDARDS.md` |
| Configuración y entorno | README |
| Por qué cambió algo | El mensaje de commit |
| Un apaño o algo pendiente | Un issue |

`AGENTS.md` no es destino: se carga en cada sesión y solo debe apuntar a dónde están las cosas. Si `CODING_STANDARDS.md` o `docs/adr/` no existen, se crean.

**Cómo se usa cada destino**
- **Issue**: un ticket nuevo en `exercises/` (`../exercises/` desde la app) con `estado: backlog`, `tipo: chore` y el siguiente `id` libre (BKT-107, BKT-108…), con el apaño o lo pendiente explicado en el cuerpo. El commit lo nombra: *movido → BKT-107*.
- **ADR**: cuando el comentario explica por qué se hace algo de una forma y no de otra, o nombra una alternativa que se descartó. Uno por decisión, en `docs/adr/NNNN-<slug>.md` numerado desde `0001`, con tres apartados: contexto, decisión y alternativas descartadas. Lo escribe quien hace el cambio y lo valida la revisión del pull request, como el resto del cambio.
- **Directivas**: solo se permiten `eslint-disable`, `eslint-disable-next-line`, `eslint-enable`, `@ts-expect-error`, referencias `///` y shebangs. Cualquier otra se trata como comentario: `@ts-ignore` se cambia por `@ts-expect-error`, y `@ts-nocheck`, `prettier-ignore` (el proyecto no usa Prettier) o `c8 ignore` se quitan.

**Criterios**
- Una regla de ESLint local en `eslint.config.js` prohíbe los comentarios en `.ts`, `.astro` y `.mjs`, también los JSDoc (`/** */`), salvo las directivas de la lista de arriba.
- La regla corre en `npm run lint`, así que `npm run check` falla si vuelve un comentario.
- La tabla de arriba queda en `CODING_STANDARDS.md`.
- Los mensajes de commit listan cada comentario como *borrado* o *movido → destino*.
- `npm run check`, `npm run build` y `npm run test:e2e` pasan.
