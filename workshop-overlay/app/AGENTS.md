# BKT Bank – Development Guidelines

BKT Bank es una banca online **ficticia** para el workshop de desarrollo agéntico. Es un único sitio **Astro 7** (salida estática prerenderizada) con **Tailwind CSS v4**. Los datos viven en una base **SQLite** local accedida con **Drizzle ORM + el driver `node:sqlite` de Node**; las páginas consultan la BD directamente en el frontmatter durante el build. No hay backend separado ni framework de UI en cliente.

Todos los comandos `npm` se ejecutan desde `app/`. Las reglas del repo (rama `main`, glosario del workshop) están en el `AGENTS.md` de la raíz.

## Agent notes

- Antes de tocar código, lee la guía de su tecnología en `.github/instructions/` (en la raíz del repo): `astro`, `drizzle` o `tests`.
- Termina una tarea con el cambio y su verificación, sin ficheros markdown de resumen.
- Usa rutas absolutas en scripts y comandos.
- Todos los datos son ficticios: cuentas, importes y nombres inventados, nunca reales.

## Code standards

- TypeScript con tipos explícitos en parámetros y retornos, sobre todo en `db/` y `src/lib/`.
- Antes de cada commit: `npm run lint`, `npm run typecheck:all` y `npm run test:unit` (skill `quality-checks`). Para cambios de frontend, también `npm run test:e2e`.
- Si cambias el esquema (`db/schema.ts`): `npm run db:generate` y commitea la migración.
- Actualiza este fichero y el README al añadir funcionalidad, scripts o estructura.

### Data layer (Drizzle + Node SQLite)

- Tablas en `db/schema.ts`; los cambios se gestionan con migraciones de drizzle-kit.
- Helpers de acceso a datos en `src/lib/` con `db` **inyectable** como primer argumento.
- Lógica CSV/seed como funciones puras en `db/transforms.ts`.
- Importes **siempre en céntimos (enteros)**, con signo: negativo = cargo, positivo = abono. Nunca uses `float` para dinero.
- Datos derivados del seed deterministas (sin `Math.random`, sin `Date.now`) para builds reproducibles.
- Ordena siempre por columnas estables.

### Astro

- Páginas, layouts y componentes son `.astro`. Consulta datos en el frontmatter vía `src/lib/`.
- Rutas dinámicas: `getStaticPaths()` + `export const prerender = true`.
- Mantén un `404.astro`. Añade `<script>` solo si hay interactividad real.
- Todo elemento interactivo o relevante para tests lleva `data-testid`.

### Styling

- Solo utilidades Tailwind; tema oscuro (tokens `ink-*` en `global.css`), acento **naranja** (`orange`) con matices violeta/coral. Nunca logos ni texto de marcas reales.
- Tema claro/oscuro: clase `dark` en `<html>` (script anti-parpadeo en `Layout.astro`, botón `theme-toggle` en `AppNav.astro`, preferencia en `localStorage`). `global.css` remapea tokens en claro; las superficies que siguen oscuras llevan `.on-dark`. Prueba axe en ambos temas.
- Dos radios de esquina del tema: `rounded-box` (8 px) para lo que agrupa contenido y `rounded-control` (12 px) para botones, enlaces con aspecto de botón y campos; `rounded-full` para lo redondo. Solo quedan fuera las marcas de los gráficos de la Traza, el chip de `PaymentCard.astro` y el `lg:rounded-none` de la navegación. `src/lib/radius-norm.test.ts` falla con cualquier otro radio en `src/`.
- Superficies con `.glass`; textos sobre gradientes naranja en `ink-950` (contraste AA).
- Cumple WCAG 2.1 AA (los tests e2e ejecutan axe).
- Interfaz en español (`lang="es"`).

## Gotchas

- `predev` y `prebuild` ejecutan `db:setup` (migrate + seed); no hace falta lanzarlo a mano.
- Si `npm run test:e2e` falla con "exited early", ejecuta `npx astro preview stop`.
- `tsgo` (TypeScript 7) se usa solo para type-check; el paquete `typescript` clásico se queda en v6 para ESLint y `astro check`.
