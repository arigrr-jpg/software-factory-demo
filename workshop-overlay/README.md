# BKT Workshop Agentic

Repositorio para el Workshop con Bankinter del próximo **17 de diciembre de 2026**.

Contiene una banca online **ficticia** ("BKT Bank") sobre la que practicar desarrollo asistido por agentes. Está basada en el stack y los principios de [tailspin-toys](https://github.com/github-samples/tailspin-toys).

## Estructura

```
├── app/                 # Aplicación BKT Bank (Astro + Tailwind + Drizzle + SQLite)
├── docs/presentation/   # Presentación del workshop
├── exercises/           # Ejercicios propuestos para los asistentes
├── .github/             # Instrucciones, skills, agentes y CI
├── .claude/             # Skills y agentes para Claude Code (enlaces a .github/)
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

## Del plan al código

Arranca la sesión con el agente `planner`: `claude --agent planner` en Claude Code, o `/agent` en Copilot CLI. El `planner` propone decisiones numeradas con la skill `to-plan` y tú las aceptas o eliges alternativas. Cuando el plan esté cerrado:

- `spec`: el `planner` escribe la spec en español en `.scratch/<feature>/spec.md` con la skill `to-spec` y para.
- `implement`: escribe la spec y lanza dos subagentes: `implementer`, que la construye en una rama con tests y commits, y `reviewer`, que la revisa, corrige lo que nadie tiene que decidir y te devuelve solo las decisiones.

## Páginas

- `/` Posición global (cuentas y saldo total)
- `/accounts/[id]` Detalle de cuenta y movimientos
- `/cards` Tarjetas
- `/about`

> Aplicación solo con fines formativos; no es un ejemplo de aplicación bancaria de producción.
