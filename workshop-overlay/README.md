# BKT Workshop Agentic

Repositorio para el Workshop con Bankinter del próximo **17 de diciembre de 2026**.

Contiene una banca online **ficticia** ("BKT Bank") sobre la que practicar desarrollo asistido por agentes. Está basada en el stack y los principios de [tailspin-toys](https://github.com/github-samples/tailspin-toys).

## Estructura

```
├── app/                 # Aplicación BKT Bank (Astro + Tailwind + Drizzle + SQLite)
├── docs/presentation/   # Presentación del workshop
├── exercises/           # Ejercicios propuestos, que son también los tickets del tablero
├── .github/             # Instrucciones, skills y CI
├── .claude/             # Skills para Claude Code (enlace a .github/skills)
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

## Del plan a la spec

Planifica con `/lplan`: el agente propone decisiones numeradas y tú las aceptas o eliges alternativas. Cuando el plan esté cerrado, responde `spec` para escribir la spec en `.scratch/<feature>/spec.md`, o `implement` para escribirla e implementarla a continuación. La spec la escribe la skill `to-spec`, en español.

## Tickets y tablero

Con `npm run dev` en `app/`, la app está en `http://localhost:4321/` y el tablero de tickets en `http://localhost:4321/tablero`.

1. Pide al agente `explorer` (Copilot u opencode): «explora el ticket BKT-101», o «explora los tickets» para todos los de *Backlog*. Los pasa a *To Do* con la etiqueta `agent:implement`, `needs-a-human` o `agent:blocked` y su exploración, y lleva los duplicados a *Done*.
2. Abre un ticket de *To Do* con `agent:implement`, pulsa «Copiar para el agente» y dáselo a tu agente.

## Páginas

- `/` Posición global (cuentas y saldo total)
- `/accounts/[id]` Detalle de cuenta y movimientos
- `/cards` Tarjetas
- `/about`
- `/tablero` Tablero de tickets (solo en local)

> Aplicación solo con fines formativos; no es un ejemplo de aplicación bancaria de producción.
