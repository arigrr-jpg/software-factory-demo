---
id: BKT-102
tipo: feature
temas: [ahorro, plan]
estado: todo
etiquetas: [needs-a-human]
---

# Huchas de ahorro

Cada día 26 se mueven 300 € de la Cuenta Nómina a la Cuenta Ahorro, pero el ahorro es un único saldo (9.112,50 €) con un gráfico. Permite crear huchas como «Viaje a Japón» o «Fondo de emergencia», cada una con nombre, importe objetivo y fecha límite opcional. Varias huchas conviven en la Cuenta Ahorro, y cada traspaso al ahorro indica a qué hucha va.

**Criterios**
- Para cada hucha se ve de un vistazo, sin hacer cuentas: para qué es, cuánto lleva del objetivo (p. ej. «1.200 € de 3.000 €» con barra de progreso) y si va al día para llegar a la fecha.
- Se lee bien en modo claro y oscuro.

**Por decidir**
- De dónde sale el dinero de una hucha: cada traspaso cuenta para una hucha concreta, una hucha por cuenta (el saldo es el progreso) o importe introducido a mano.
- Qué se muestra del saldo de la Cuenta Ahorro que no está asignado a ninguna hucha.
- Qué significa «ir al día»: por delante o por detrás de un ritmo constante hasta la fecha.
- Dónde aparecen las huchas: página nueva, sección de la Cuenta Ahorro, inicio o las tres.
- Si una hucha completada se ve distinta (celebrada, archivada).

## Triaje

**Veredicto: `needs-a-human`.** El propio ticket deja cinco decisiones abiertas, y una afecta al esquema.

**Las afirmaciones se sostienen.** Los traspasos de 300 € existen en `db/transactions.csv` (líneas 10, 20 y 22: «Traspaso a ahorro» en la Nómina y «Traspaso desde nómina» en la Cuenta Ahorro, categoría `Ahorro`). Hoy no hay concepto de hucha: `db/schema.ts` solo tiene cuentas, movimientos, categorías y tarjetas. El saldo se calcula (`GLOSSARY.md`), nunca se guarda. `src/lib/insights.ts:4` trata `Ahorro` como categoría interna.

**Radio de impacto.** Esquema y migración primero: tabla `goals` nueva y, según la opción elegida, una columna en `transactions` (`goal_id`) con su migración (`npm run db:generate`) y datos semilla deterministas. Después un helper en `src/lib/` con `db` inyectable y tests, UI en la Cuenta Ahorro y/o la portada (claro y oscuro, WCAG AA), y `GLOSSARY.md` con **Goal/Hucha**. Hay que actualizar E2E.

**Puerta de un solo sentido**: el modelo de datos (qué asocia un traspaso con una hucha) condiciona la semilla y es costoso de cambiar después.

### Preguntas abiertas

1. ¿De dónde sale el dinero de una hucha: cada traspaso cuenta para una hucha concreta (`goal_id` en `transactions`), una hucha por cuenta o un importe introducido a mano?
2. ¿Qué se muestra del saldo de la Cuenta Ahorro no asignado a ninguna hucha?
3. ¿Qué significa «ir al día»: por delante o por detrás de un ritmo constante hasta la fecha límite? ¿Y si no hay fecha?
4. ¿Dónde aparecen las huchas: página nueva, sección de la Cuenta Ahorro, portada o las tres?
5. ¿Una hucha completada se ve distinta (celebrada, archivada)?
6. ¿Cómo se nombra en el código y el glosario (`Goal`/`Hucha`)? Y los traspasos históricos, ¿a qué hucha se asignan?
