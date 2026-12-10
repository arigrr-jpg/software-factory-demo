---
id: BKT-103
tipo: chore
prioridad: baja
temas: [lint, outer-loop]
etiqueta: agent:explore
---

# Reubicar los comentarios del código

El código de la app tiene más de 200 líneas de comentarios en `src/`, `db/`, `api/`, `scripts/` y `.sandcastle/`. Algunos repiten lo que ya dice el código; otros guardan información que no está en ningún otro sitio. Añade una regla de lint que prohíba los comentarios y deja que el agente recorra el código en un outer loop hasta que el lint pase, decidiendo comentario a comentario si lo borra o mueve su información a otro sitio.

**El loop**
1. `npm run lint` lista los comentarios que quedan, con fichero y línea.
2. El agente toma un fichero y decide, para cada comentario, según la tabla de abajo.
3. Commit del fichero; el hook de pre-commit pasa `npm run check`.
4. Vuelve al paso 1. El loop termina con 0 errores de lint.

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

`AGENTS.md` y la spec no son destino: `AGENTS.md` se carga en cada sesión y solo debe apuntar a dónde están las cosas, y la spec vive en `.scratch/` y se descarta.

**Criterios**
- Una regla de ESLint local en `eslint.config.js` que prohíbe comentarios en `.ts`, `.astro` y `.mjs`, salvo directivas: `eslint-disable`, `@ts-expect-error`, referencias `///` y shebangs.
- Los workflows de `.github/workflows/` quedan fuera: sus comentarios son la documentación que pide `AGENTS.md`.
- La tabla de decisión vive en una skill o en `CODING_STANDARDS.md`, para que el agente decida igual en cada vuelta.
- Cada commit o pull request lista cada comentario como *borrado* o *movido → destino*.
- `npm run check`, `npm run build` y `npm run test:e2e` pasan al terminar.

**Para comentar**
El lint comprueba que no quedan comentarios, no que la información se conservó: un agente llega a 0 errores borrándolo todo. ¿Quién revisa la lista de decisiones: la phase Review, una persona en el human gate o las dos?
