---
description: 'Astro patterns for pages, layouts, components and routing'
applyTo: '**/*.astro'
---

# Astro Instructions

El sitio es **estático** (`output: 'static'`): sin framework de cliente ni API. Las páginas leen datos en el frontmatter, en build, con los helpers de `app/src/lib/`.

- Layout común en `src/layouts/Layout.astro` (`lang="es"`, `<slot />`, estilos globales).
- Define `interface Props` en el frontmatter de cada componente.
- Rutas dinámicas con `getStaticPaths()` y `export const prerender = true`:

```astro
export const getStaticPaths = (async () => {
  const ids = await getAllAccountIds(getDatabase());
  return ids.map((id) => ({ params: { id: String(id) } }));
}) satisfies GetStaticPaths;
```

- Muestra importes con el componente `Amount.astro` / `formatMoney`; nunca formatees a mano.
- No hagas fetching en cliente. JS en cliente solo con `<script>` y elementos nativos (`<button>`, `<a>`).
- Cada elemento interactivo lleva `data-testid`; usa HTML semántico (`<nav>`, `<table>` con `<caption>` y `scope`).
- Type-check de `.astro`: `npm run typecheck:astro`.
