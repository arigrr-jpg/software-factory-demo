# BKT Bank · Workshop de desarrollo agéntico

Repositorio del workshop sobre la evolución del desarrollo agéntico: de los prompts a los loops y de los loops a la software factory. Contiene la teoría, los ejercicios prácticos y **BKT Bank**, una banca online **ficticia** sobre la que trabaja la software factory.

## Estructura

```
├── contenido/fuentes/   # Resúmenes de artículos, vídeos y transcripciones (teoría en bruto)
├── exercises/           # Ejercicios propuestos para los asistentes, que son también los tickets de /tablero
├── db/, src/, e2e-tests/  # App BKT Bank
├── .sandcastle/         # Scripts y prompts de la software factory
├── .agents/skills/      # Skills que usan los agentes de la factory (y to-plan, para planificar)
├── .agents/agents/      # Agentes del flujo local: planner, implementer, reviewer
├── docs/agents/         # Configuración de las skills de mattpocock (to-spec escribe en .scratch/)
├── GLOSARIO.md          # Vocabulario canónico del workshop
├── GLOSSARY.md          # Vocabulario de dominio de la app (lo leen los agentes)
├── CODING_STANDARDS.md  # Punto de entrada de estándares para los agentes
└── AGENTS.md            # Instrucciones para agentes (CLAUDE.md lo importa)
```

## La app

- **Astro 7**: sitio estático prerenderizado; sin backend separado.
- **Drizzle ORM + SQLite** (`node:sqlite`): las páginas consultan la BD en el frontmatter, en build.
- **Tailwind CSS v4**: tema naranja con modo claro y oscuro.
- **Vitest** (unit) y **Playwright + axe** (e2e y accesibilidad).
- **TypeScript 7** (`tsgo`) para type-check, junto al paquete `typescript` clásico en v6 para ESLint y `astro check`.

Datos ficticios en `db/*.csv` (cuentas, movimientos, tarjetas). Importes en céntimos enteros.

Páginas: `/` posición global, `/accounts/[id]` detalle de cuenta y movimientos, `/cards` tarjetas, `/resumen/[month]` el resumen mensual de cada mes con Movimientos (p. ej. `/resumen/2026-11`), `/about`, `/tablero`, el tablero de tickets, y `/factory-insights`, la traza de la software factory.

### Tablero de tickets

`/tablero` muestra los tickets de `exercises/` en las columnas de un Kanban board de Jira (Backlog, To Do, In Progress, In Review, Done) según su `estado`, con sus `etiquetas` de la software factory como chips. Todo sale del frontmatter de cada fichero; con `npm run dev` se actualiza al guardarlo, y el build estático (Vercel) lo publica tal como estaba al compilar. Al pulsar un ticket se abre con su triaje, el prompt para Copilot (con el agente que hay que usar) y el botón «Copiar prompt». Los tickets de Backlog no tienen prompt hasta el triaje; en To Do, el prompt usa el agente `planner` si el triaje deja preguntas abiertas y el `implementer` si no. El agente `triager` hace el triaje: «haz el triaje del ticket BKT-103», o sin nombrar ninguno, todos los de Backlog.

## Puesta en marcha

Requiere [Node.js](https://nodejs.org/) 22.13 o superior.

```bash
npm ci
npx playwright install chromium   # solo para los tests e2e
npm run dev                       # http://localhost:4321 (migra y puebla la BD antes)
```

| Comando | Descripción |
|---------|-------------|
| `npm run dev` / `build` / `preview` | Servidor, build estático y preview |
| `npm run check` | Lint, ambos type-checks y tests unitarios (lo ejecuta el hook de pre-commit) |
| `npm run test:unit` | Tests unitarios (Vitest) |
| `npm run test:e2e` | Tests e2e y accesibilidad (build + preview antes) |
| `npm run db:generate` / `db:setup` | Migraciones y seed |

Si `test:e2e` falla con "exited early", ejecuta `npx astro preview stop`. Si editas los CSV, borra `bktbank.db` y ejecuta `npm run db:setup`: el seed es idempotente y no reconcilia filas cambiadas.

La instalación en la nube usa [npm público](https://registry.npmjs.org/); los lockfiles solo pueden contener URLs de npm público y CI rechaza otros orígenes.

## Software factory

Cuatro workflows de GitHub Actions ejecutan Claude Code sobre issues y pull requests, disparados por etiquetas:

| Etiqueta | Workflow | Qué hace |
| --- | --- | --- |
| `agent:triage` (issue) | `agent-triage.yml` | Lee en lote todos los issues abiertos con `agent:triage`, cierra duplicados, comenta lo que encuentra y pasa los casos claros a `agent:implement` |
| `agent:implement` (issue) | `agent-implement.yml` | Construye el ticket en una rama y abre un PR en borrador con `agent:review` |
| `agent:review` (PR) | `agent-review.yml` | Revisa contra `CODING_STANDARDS.md` y el ticket, hace commit de los arreglos, deja comentarios para las decisiones y activa el auto-merge cuando no queda ninguna |
| `agent:implement-spec` (issue) | `agent-implement-spec.yml` | Corta una spec en una cola de tickets y los construye uno a uno sobre la rama `spec/<n>` (también cada 15 minutos y tras cada merge) |

Los agentes hacen commit a través de un hook de husky que ejecuta `npm run check`.

**Auto-merge.** Se decide por pull request, sin etiquetas. Tras su veredicto, `agent-review.yml` activa el auto-merge de GitHub solo si Standards y Spec dan PASS, el revisor escribe `## Automerge: YES`, no deja hallazgos, la rama es `agent/*` y el diff no toca rutas de riesgo (`.github/`, `.sandcastle/`, `.agents/`, `.husky/`, `scripts/`, `api/`, `db/migrations/`, `package.json`, `package-lock.json`, `vercel.json`). GitHub mergea cuando pasa *Run tests*. Si no, el PR espera a una persona con un comentario que dice por qué.

- Un ticket suelto (`agent:implement`) va a `main`, y `deploy.yml` lo despliega.
- Una spec (`agent:implement-spec`) trabaja en la rama `spec/<n>`: cada ticket se construye sobre ella y su PR va contra ella. El ticket se cierra al mergear su PR, así que lo que depende de él se construye encima; un PR que espera a una persona solo frena a sus dependientes. Cuando todos están mergeados, el workflow abre el PR `spec/<n>` → `main`, que siempre mergea una persona.

Para activarlo, una vez: en **Settings → General** marca *Allow auto-merge*, y en **Settings → Rules → Rulesets** crea un ruleset de ramas para `main` y `spec/*` que exija los checks de *Run tests*. Sin eso, GitHub rechaza el auto-merge y el PR espera a una persona.

**Botón *Proponer cambio*.** Convierte lo que escribe alguien en un issue con la etiqueta `agent:triage`, que arranca la phase Triaje. Está apagado salvo con `PUBLIC_WORKSHOP_FEEDBACK=true` (en local, ponlo en `.env.local`). Funciona de dos formas:

- **En desarrollo** (`npm run dev`): crea el issue en el repo de `origin` con tu login de `gh` (necesita `gh auth login`). Es un middleware del servidor de Vite (`src/lib/feedback-dev-server.ts`): no forma parte de `npm run build`, solo acepta peticiones desde localhost y permite un issue cada 10 segundos.
- **En el workshop, desplegado en Vercel**: los participantes no necesitan cuenta de GitHub. Escriben su nombre y el código del workshop, y la Vercel Function `api/feedback.ts` crea el issue con un token que solo vive en el servidor (lógica y límites en `src/lib/workshop-feedback.ts`).

**Factory Insights (`/factory-insights`), la traza de la software factory.** Muestra qué hizo la software factory con cada issue como un recorrido: cada ejecución (run) de un agente es un paso, con su duración y, plegados, sus jobs, pasos y el final de su log; la decisión de cada agente (el veredicto del triaje, la revisión, el automerge) va en una tarjeta debajo; los cambios de etiquetas quedan en una línea discreta con los colores de GitHub (sin `agent:in-progress`), cada parón de media hora o más queda marcado (esperando a una persona o en cola), y si la factory espera a una persona, el recorrido acaba en un *Human gate* que dice qué hacer (`src/lib/factory-story.ts`). Encima del recorrido, la eficiencia del flujo (qué parte del lead time trabajó un agente, esperó a una persona o estuvo en cola), las intervenciones humanas y los reintentos (`src/lib/factory-flow.ts`). Arriba, las métricas: yield (entregados frente a descartados), qué parte de los abiertos piden una persona, lead time mediano, entregados por día en los últimos 7 días y, por agente, ejecuciones, éxitos, fallos, duración mediana y tiempo total de sus últimas 100; CI (tests y despliegue) va aparte. También cuántos PRs de agentes (ramas `agent/*`, de los últimos 100) se cerraron sin mergear, frente a los mergeados y los abiertos. En la lista de tickets, una spec muestra solo el ticket padre; sus tickets se despliegan con «Ver N tickets», o solos si abres uno de ellos. Se refresca cada 15 s, y el diálogo de *Proponer cambio* enlaza a `/factory-insights#<n>` del issue recién creado. Un run se une a su ticket por su `run-name` (`Triage #<n> · …`), por el enlace a sus logs en un comentario del agente, por el sufijo de la rama `agent/…-<run_id>` o por la rama del PR del ticket (`src/lib/factory-trace.ts`). Funciona de dos formas:

- **En desarrollo** (`npm run dev`): lee GitHub con `gh api` como tú, en el repo de `origin` (`src/lib/factory-dev-server.ts`, `/__factory`, solo desde localhost).
- **En Vercel**: la Vercel Function `api/factory.ts` lee con un token de solo lectura que vive en el servidor; el CDN guarda cada respuesta 10 s. La página pide el código del workshop (`WORKSHOP_CODE`, el mismo de *Proponer cambio*, y lo recuerda en el navegador), y la función responde como mucho 120 peticiones por minuto y bloquea los códigos 10 minutos tras 30 fallos (`src/lib/factory-access.ts`). Así un bot no gasta el cupo de la API de GitHub, que comparten todos los tokens de la misma cuenta, también los de los agentes. Sin `FACTORY_GITHUB_TOKEN` la página dice que no está configurada.

**De un plan a una spec.** Arranca la sesión con el agente `planner` (`claude --agent planner`): planifica con la skill `to-plan` y, cuando el plan esté cerrado, responde `spec` o `implement`. En los dos casos el `planner` escribe la spec en español en `.scratch/<feature>/spec.md` con la skill `to-spec`. Con `implement`, además lanza el subagente `implementer`, que la construye en una rama, y después el `reviewer`, que la revisa, corrige lo que nadie tiene que decidir y te devuelve solo las decisiones. Arrastra ese fichero al formulario de *Proponer cambio* (o usa *Cargar .md*): el primer `# título` rellena el título y el resto, la descripción. Para que la cola de `agent:implement-spec` la trabaje, añade esa etiqueta al issue a mano.

Para desplegarlo en Vercel:

1. Crea un token *fine-grained* con acceso solo a este repo y el permiso **Issues: read and write**.
2. Importa el repo en Vercel (preset Astro, Node 22 o superior) y define estas variables de entorno:
   - `PUBLIC_WORKSHOP_FEEDBACK=true`: muestra el botón en el build estático.
   - `FEEDBACK_GITHUB_TOKEN`: el token del paso 1.
   - `FEEDBACK_REPO`: `owner/repo` donde se crean los issues.
   - `WORKSHOP_CODE`: el código que das en la sala; abre el formulario y Factory Insights. Cámbialo al acabar y vuelve a desplegar para cerrar los dos.
   - `FACTORY_GITHUB_TOKEN`: para `/factory-insights`, otro token *fine-grained* de este repo, solo lectura: **Actions**, **Issues**, **Pull requests** y **Metadata**. `FACTORY_REPO` (`owner/repo`) es opcional; sin ella usa `FEEDBACK_REPO`.
3. Comprueba que la etiqueta `agent:triage` existe en el repo.
4. Activa el despliegue automático: ejecuta `npx vercel link` en local y, en **Settings → Secrets and variables → Actions**, crea `VERCEL_TOKEN` (un token de Vercel) y `VERCEL_ORG_ID` y `VERCEL_PROJECT_ID` (los valores de `.vercel/project.json`).

Desde entonces, `deploy.yml` despliega a producción cada merge a `main` cuando *Run tests* pasa entero. `vercel.json` apaga los despliegues Git propios de Vercel para que cada merge despliegue una sola vez. Para volver a desplegar sin merge (por ejemplo, tras cambiar `WORKSHOP_CODE`), lanza *Deploy to Vercel* a mano desde Actions.

La función solo acepta peticiones de la propia web, comprueba el código en tiempo constante, bloquea los códigos durante 10 minutos tras 30 fallos, admite una propuesta cada 30 s y cinco por hora por nombre, y como mucho 60 por hora en total. Los límites son por instancia de la función, no globales.

Configuración, en **Settings → Secrets and variables → Actions**:

- `CLAUDE_CODE_OAUTH_TOKEN`: ejecuta `claude setup-token` en local y pega el token.
- `FACTORY_PAT`: un token de acceso personal *fine-grained* para este repositorio con Issues, Pull requests, Contents, Workflows y Actions en lectura/escritura.

## Exportar al repo del workshop

Este repo es la fuente de verdad del repo del workshop (`bkt-workshop-agentic`, el que reciben los participantes). Los cambios van siempre de aquí allí:

```bash
scripts/export-workshop.sh ../bkt-workshop-agentic   # deja el resultado en stage, sin commit
```

El script exporta el `HEAD` de este repo: la app va a `app/`; `contenido/`, `exercises/` y `GLOSARIO.md` mantienen su ruta. Después copia encima `workshop-overlay/`, con los ficheros que en el workshop son distintos (`AGENTS.md`, README, `.github/instructions/`, skills, devcontainer). `docs/presentation/` vive solo en el repo del workshop y el script no la toca. Lo de la factory (`.sandcastle/`, `api/`, workflows, Vercel) no se exporta, y el botón *Proponer cambio* queda apagado porque el workshop no define `PUBLIC_WORKSHOP_FEEDBACK`.

## Licencia

MIT. Ver [LICENSE](./LICENSE). Basado en [github-samples/tailspin-toys](https://github.com/github-samples/tailspin-toys).

> Aplicación solo con fines formativos; no es un ejemplo de aplicación bancaria de producción.
