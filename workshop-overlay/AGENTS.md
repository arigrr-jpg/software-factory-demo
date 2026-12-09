# Workshop de desarrollo agéntico · BKT Bank

Repo del workshop: la teoría (`contenido/`, `docs/presentation/`), la práctica (`exercises/`) y la app BKT Bank (`app/`), sobre la que trabaja la software factory. Para trabajo dentro de `app/`, sigue `app/AGENTS.md`.

- Haz commit y push a `main` solo cuando se pida explícitamente; trabaja en una rama.
- Escribe en español.

## Glosario

`GLOSARIO.md` es el vocabulario canónico del workshop. Léelo antes de escribir teoría, slides, ejercicios, prompts o skills, y mantenlo en el mismo cambio:

- Escribe cada concepto con su término canónico. Si el texto usa una palabra de `_Evitar_`, cámbiala por el término.
- Cuando el texto introduzca un concepto que el glosario no tiene, añade la entrada en ese mismo cambio, con el formato del fichero: término en negrita, una o dos frases que dicen qué es, y `_Evitar_` con los sinónimos descartados.
- Los términos que vienen de las fuentes o de las herramientas en inglés se quedan en inglés; las excepciones están en el propio glosario (p. ej. **Agente**).
- Un término `_Provisional_` puede cambiar. Al renombrarlo, cambia todas sus apariciones en el repo en el mismo cambio y mueve el nombre viejo a `_Evitar_`.

El vocabulario de dominio de la app (cuentas, movimientos, tarjetas) va en el glosario de `app/`, nunca en `GLOSARIO.md`.

## Contenido

`contenido/fuentes/<slug>.md` guarda un resumen por fuente (artículo, vídeo o transcripción): enlace, autor, fecha, resumen en nuestras palabras y los términos del glosario que introduce. Cita como mucho frases cortas; el texto íntegro de la fuente se queda fuera del repo.

## Plan y spec

- `to-plan` (`.github/skills/to-plan`) acuerda el plan con propuestas numeradas antes de tocar código. Responder `spec` o `implement` cierra el plan.
- Ambas respuestas invocan `to-spec` (`.github/skills/to-spec`), que escribe la spec en español en `.scratch/<feature>/spec.md` (ignorado por git). Con `implement`, el agente implementa después a partir de la spec.
