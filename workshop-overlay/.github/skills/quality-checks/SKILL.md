---
name: quality-checks
description: Ejecuta y depura los tests unitarios (Vitest), lint (ESLint) y type checks (tsgo + astro check) de BKT Bank. Úsalo antes de commits, pushes o merges, o al ejecutar npm run test:unit, lint o typecheck:all.
allowed-tools:
  - shell
---

# Quality Checks

Ejecuta todo desde `app/` (tras `npm ci`).

| Check | Comando | Cuándo |
|-------|---------|--------|
| Unit tests | `npm run test:unit` | Cambios en `db/` o `src/lib/` |
| Lint | `npm run lint` | Cambios en TypeScript o Astro |
| Type check | `npm run typecheck:all` | Cambios en TypeScript o Astro |
| E2E | `npm run test:e2e` | Cambios de frontend (ejecutar directamente) |

## Troubleshooting

- **Módulos no encontrados**: `npm ci`; si faltan tipos de Astro, `npx astro sync`.
- **`no such table` / páginas vacías**: `npm run db:setup`. Para regenerar desde cero: `rm -f bktbank.db && npm run db:setup`.
- **Fallos tras cambiar el esquema**: `npm run db:generate` y actualiza fixtures.
- **Lint**: `npm run lint -- --fix`; prefija con `_` lo intencionadamente no usado; no uses `eslint-disable` sin justificar.
- **E2E "Process from config.webServer exited early"**: hay un preview previo; `npx astro preview stop`.
- **Un solo fichero**: `npx vitest run src/lib/accounts.test.ts`.

## Política

Todo debe pasar antes de commitear. No omitas ni desactives tests sin justificación. La funcionalidad nueva incluye tests.
