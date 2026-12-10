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

Los ejercicios de `exercises/` son tickets. Arranca la app (`npm run dev` en `app/`) y abre `http://localhost:4321/tablero` junto a la app en `http://localhost:4321/`.

1. Pide al agente `explorer` (Copilot o opencode) que explore los tickets. Hace el mismo triaje que la software factory: agrupa, busca duplicados en el código y deja cada ticket en *Listo para implementar*, *Necesita persona* o *Bloqueado*, con su comentario de exploración.
2. Coge un ticket de *Listo para implementar*, pulsa «Copiar para el agente» y dáselo a tu agente. Pasa a *En curso* y, con el commit, a *Hecho*.
3. «Abrir en Vercel con estas etiquetas» abre el tablero desplegado con tus etiquetas, guardadas en tu navegador.

## Páginas

- `/` Posición global (cuentas y saldo total)
- `/accounts/[id]` Detalle de cuenta y movimientos
- `/cards` Tarjetas
- `/about`
- `/tablero` Tablero de tickets del workshop

> Aplicación solo con fines formativos; no es un ejemplo de aplicación bancaria de producción.
