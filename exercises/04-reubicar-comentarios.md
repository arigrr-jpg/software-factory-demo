---
id: BKT-104
tipo: chore
temas: [lint, outer-loop]
estado: backlog
prompt:
  - En un worktree nuevo, ../bkt-104-implementer, usa el agente implementer para implementar el ticket BKT-104
  - /goal en un worktree nuevo, ../bkt-104-goal, implementa el ticket BKT-104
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
- Los mensajes de commit listan cada comentario como *borrado* o *movido → destino*.
- `npm run check`, `npm run build` y `npm run test:e2e` pasan.
