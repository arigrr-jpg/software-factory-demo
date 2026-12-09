---
description: 'Vitest and Playwright testing guidelines'
applyTo: '**/*.test.ts,**/*.spec.ts'
---

# Testing Guidelines

## Unit (Vitest, `*.test.ts`)

- Junto al código: `transforms.test.ts` junto a `transforms.ts`, `accounts.test.ts` junto a `accounts.ts`.
- Transforms: sin BD; cubre camino feliz, entrada vacía y determinismo (`it.each` para matrices).
- Helpers: usa `createTestDatabase()` (BD `:memory:` real, sin mocks) y siembra solo lo necesario.
- Cubre: éxito, no encontrado (`null`), BD vacía y orden determinista.
- Arrange-Act-Assert, un comportamiento por `it`, tipos explícitos.
- Los importes se comparan en céntimos, no en strings formateados (salvo en tests de `money.ts`).

## E2E (Playwright, `*.spec.ts`)

- Localiza con `data-testid` o roles accesibles; evita selectores CSS frágiles.
- Cada página nueva se añade a `e2e-tests/accessibility.spec.ts` (axe WCAG 2.1 A/AA, debe dar 0 violaciones).
- `npm run test:e2e` hace build + preview. Si falla con "exited early": `npx astro preview stop`.
