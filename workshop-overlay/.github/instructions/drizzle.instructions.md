---
description: 'Drizzle ORM + Node SQLite data layer patterns'
applyTo: 'app/db/**/*.ts,app/src/lib/*.ts'
---

# Drizzle ORM + Node SQLite Instructions

- `db/schema.ts`: tablas `accounts`, `categories`, `transactions`, `cards`, `holdings` y tipos inferidos. Fuente única del esquema.
- `db/transforms.ts`: funciones **puras** (parseo CSV, conversión a céntimos). Sin acceso a BD.
- `db/seed.ts`: seed idempotente desde los CSV de `db/`.
- `db/migrate.ts` / `db/migrations/`: migraciones generadas (no editar a mano).
- `db/test-helpers.ts`: `createTestDatabase()` devuelve una BD `:memory:` migrada.
- `src/lib/db.ts`: `getDatabase()` / `createDatabase(url)` según `DATABASE_URL` (por defecto `file:bktbank.db`).
- `src/lib/accounts.ts`: helpers tipados con `db` inyectable.

## Convenciones

- `sqliteTable`, PK `integer('id').primaryKey({ autoIncrement: true })`, FKs con `.references(() => other.id)`.
- Importes en **céntimos enteros con signo** (`amount_cents`); el saldo es `opening_balance_cents + sum(transacciones)`.
- Fechas en ISO `YYYY-MM-DD` (texto).
- Mapea filas a los tipos de `src/types/bank.ts` en un único sitio; no filtres filas de Drizzle a los componentes.
- Ordena siempre por columna estable (`name`, `bookingDate desc, id desc`).

## Migraciones

1. Edita `schema.ts` → 2. `npm run db:generate` → 3. `npm run db:setup` → 4. Commitea esquema **y** migración.

La BD debe estar migrada y poblada antes de `astro build` (lo hacen `predev`/`prebuild`). Requiere Node ≥ 22.13; no añadas drivers SQLite con binarios nativos.
