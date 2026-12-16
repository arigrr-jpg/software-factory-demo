# BKT Workshop Agentic

Repositorio para el Workshop con Bankinter del próximo **17 de diciembre de 2026**.

Contiene una banca online **ficticia** ("BKT Bank") sobre la que practicar desarrollo asistido por agentes. Está basada en el stack y los principios de [tailspin-toys](https://github.com/github-samples/tailspin-toys).

## Estructura

```
├── app/                 # Aplicación BKT Bank (Astro + Tailwind + Drizzle + SQLite)
├── exercises/           # Ejercicios propuestos, que son también los tickets del tablero
├── docs/presentation/   # Presentación del workshop
├── .github/             # Instrucciones, skills, agentes y CI
├── .claude/             # Skills y agentes para Claude Code (enlaces a .github/)
├── .opencode/agents/    # Agentes para opencode (enlaces a .github/agents)
├── .devcontainer/
├── GLOSARIO.md          # Vocabulario canónico del workshop
├── AGENTS.md            # Instrucciones para agentes (CLAUDE.md lo importa)
└── CLAUDE.md
```

## Arquitectura de la app

- **Astro 7**: sitio estático prerenderizado; sin backend separado.
- **Drizzle ORM + SQLite** (`node:sqlite`): las páginas consultan la BD en el frontmatter, en build.
- **Tailwind CSS v4**: tema oscuro.
- **Vitest** (unit) y **Playwright + axe** (e2e y accesibilidad).
- **TypeScript 7** (`tsgo`) para type-check.

Datos ficticios en `app/db/*.csv` (cuentas, movimientos, tarjetas). Importes en céntimos enteros.

## Puesta en marcha

Requiere Node.js ≥ 22.13.

```bash
cd app
npm ci
npm run dev        # http://localhost:4321 (migra y puebla la BD antes)
```

O pídeselo al agente: `/workshop-install` comprueba Node, instala las dependencias y el navegador de los tests e2e, arranca el servidor y te da las URLs de la app y del tablero.

Para un mapa visual del repo, escribe `/workshop-map` en el chat del agente: genera `.scratch/mapa-del-proyecto.html` y lo abre en el navegador.

Si te pierdes, `/workshop-help <paso>` (por ejemplo `/workshop-help 03-planner`) guarda tus cambios en el stash, crea la rama `paso/<paso>` desde el tag de la rama de solución del que sale ese paso y te da el prompt siguiente.

En el ejercicio 4, `/workshop-compare` compara la rama actual con el punto del que salió el loop: pasa los checks, genera `.scratch/comparativa-bkt-104.html` y lo abre en el navegador.

## Comandos (desde `app/`)

| Comando | Descripción |
|---------|-------------|
| `npm run dev` / `build` / `preview` | Servidor, build estático y preview |
| `npm run test:unit` | Tests unitarios (Vitest) |
| `npm run test:e2e` | Tests e2e y accesibilidad (requiere `npx playwright install chromium`) |
| `npm run lint` | ESLint |
| `npm run typecheck:all` | `tsgo` + `astro check` |
| `npm run db:generate` / `db:setup` | Migraciones y seed |

Si `test:e2e` falla con "exited early", ejecuta `npx astro preview stop`.

## Del plan al código

Arranca la sesión con el agente `planner`: `claude --agent planner` en Claude Code, o `/agent` en Copilot CLI. El `planner` propone decisiones numeradas con la skill `to-plan` y tú las aceptas o eliges alternativas. Cuando el plan esté cerrado:

- `spec`: el `planner` escribe la spec en español en `.scratch/<feature>/spec.md` con la skill `to-spec`, te da el prompt del `implementer` y para.

Ningún agente lanza a otro; cada paso lo pides tú:

- `implementer`: construye la spec o el ticket en una rama con tests y commits. No hace push ni abre pull request.
- `reviewer`, cuando quieras la revisión: revisa los commits de la rama, corrige lo que nadie tiene que decidir y te responde en el chat solo con las decisiones. Además te abre en el navegador el informe de la revisión (`.scratch/revision-<id>.html`), con el veredicto, las capturas de antes y después y lo que te toca decidir.

## Tickets y tablero

Con `npm run dev` en `app/`, la app está en `http://localhost:4321/` y el tablero de tickets en `http://localhost:4321/tablero`.

1. Pide al agente `triager` (Copilot u opencode): «haz el triaje del ticket BKT-102», o «haz el triaje de los tickets» para todos los de *Backlog*. Los pasa a *To Do* con la etiqueta `agent:implement`, `needs-a-human` o `agent:blocked` y su triaje, y lleva los duplicados a *Done*.
2. Abre un ticket de *To Do* con `agent:implement`, pulsa «Copiar prompt» y pégalo en Copilot: el prompt ya dice qué agente usar.

## Páginas

- `/` Posición global (cuentas y saldo total)
- `/accounts/[id]` Detalle de cuenta y movimientos
- `/cards` Tarjetas
- `/about`
- `/tablero` Tablero de tickets

> Aplicación solo con fines formativos; no es un ejemplo de aplicación bancaria de producción.
