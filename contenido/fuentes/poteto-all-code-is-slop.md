# All Code Is Slop (Except Mine)

- **Enlace**: https://ai.engineer/talks/O_zcc6Xl12g-all-code-is-slop-except-mine (vídeo: https://www.youtube.com/watch?v=O_zcc6Xl12g)
- **Autor**: Lauren Tan (poteto), equipo de Grok Bot en SpaceXSI
- **Fecha**: 2026-11-11 (AI Engineer CODE; vídeo publicado el 14 de noviembre)
- **Tipo**: vídeo y transcripción

## Resumen

Tan defiende que con agentes cualquiera produce miles de pull requests, y que el trabajo del ingeniero pasa a ser mantener la calidad mientras multiplica el volumen. Lo consigue invirtiendo en el entorno del agente, ordenado en una pirámide invertida de más barato a más caro: el propio código, el análisis estático, la verificación (en ejecución y formal), la prosa (rules, skills, AGENTS.md) y la revisión humana. El código es la memoria del agente: lo que queda en el repo, atajos incluidos, se copia. Por eso cada corrección al agente se convierte en una regla de lint o en un cambio de diseño que hace imposible el error.

Ella misma lo resume en cuatro principios: que lo correcto sea lo fácil (tipos que hacen irrepresentables los estados ilegales, módulos con límites claros, borrar el código muerto y las APIs viejas); convertir el juicio en determinismo (reglas de lint y límites de imports propios, más predecibles y con menos tokens); probar el comportamiento y no solo ejemplos (integración y e2e antes que unitarios, property-based testing, fuzzing y mutation testing); y reservar el juicio del agente para lo que no decide ninguna herramienta, con evals también para las reglas y las skills.

Solo nombra dos tareas que los agentes hacen solos en su equipo: los cambios de producto, que se mergean sin revisión a fondo porque el agente usa la app y trae vídeo y capturas, y los bugs que aparecen al probar cada release, con un PR por bug y auto-merge. Cifras que da: unos 3.000 PRs suyos y 11.000 del equipo en un mes, con los reverts en torno al 0,5 %; son datos de su equipo, sin metodología publicada. Su aviso: «automating that loop just produces more slop» si el inner loop no es fiable.

## Términos

Control (determinista, agéntico y humano), Evidencia, Inner loop, Outer loop, Auto-merge
