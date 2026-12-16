# Glosario del workshop

Vocabulario común del workshop de desarrollo agéntico: la teoría, la práctica y la demo usan estas palabras y ninguna otra. Los términos que vienen de las fuentes o de las herramientas en inglés se quedan en inglés.

## La evolución

**Prompt**:
Una instrucción a un modelo, de una sola vez, cuyo resultado revisa una persona.
_Evitar_: consulta, petición

**Agente**:
Un modelo que usa herramientas por su cuenta hasta terminar una tarea.
_Evitar_: agent, bot, asistente

**Subagente**:
Un agente que otro agente lanza con una tarea, su propio contexto y sin conversación con la persona; devuelve solo el resultado.
_Evitar_: subagent, agente hijo, worker

**Inner loop**:
El ciclo propio del agente: decide, usa una herramienta, mira el resultado y repite.
_Evitar_: bucle interno, agent loop

**Outer loop**:
Un ciclo alrededor del agente que lo vuelve a ejecutar hasta que las verificaciones automáticas pasan.
_Evitar_: bucle externo, bucle hasta verde

**Condición de salida**:
Lo que hace parar un **Outer loop**: el éxito del control determinista, un máximo de vueltas, un presupuesto de tokens o tiempo, o vueltas seguidas sin progreso. Sin ella, el loop no termina.
_Evitar_: criterio de parada, stop condition

**Worktree**:
Una segunda carpeta del mismo repo de git, con su propia rama (`git worktree add`). Deja a dos agentes trabajar a la vez sobre los mismos ficheros sin pisarse.
_Evitar_: copia del repo, clon, checkout paralelo

**Software factory**:
Varios outer loops encadenados por eventos, de la idea al pull request, con una persona que aprueba al final.
_Evitar_: fábrica de software, dark factory (solo como analogía)

## Piezas

**Skill**:
Un paquete de instrucciones reutilizable que un agente carga cuando la tarea lo pide.
_Evitar_: comando, plantilla de prompt

**Tablero**:
La página `/tablero` que muestra los tickets de `exercises/` en las columnas de un Kanban board de Jira (Backlog, To Do, In Progress, In Review, Done); las etiquetas de la software factory van en cada ticket y no deciden la columna.
_Evitar_: Jira, backlog (la cabecera dice *Kanban board*)

**Traza**:
La página *Factory Insights* (`/factory-insights`) que reconstruye, desde la API de GitHub, lo que hizo la software factory con cada issue como un recorrido: las ejecuciones de los agentes como pasos (con sus logs), la decisión de cada agente, las etiquetas, los pull requests y el merge, con las métricas de lead time y de cada agente.
_Evitar_: dashboard, panel de observabilidad

**Contexto**:
Todo lo que el modelo ve cada vez que decide el siguiente paso: instrucciones, definiciones de herramientas, conversación, ficheros leídos y resultados. Es limitado (se mide en tokens) y lo que no está dentro, el agente no lo sabe.
_Evitar_: memoria, prompt (el prompt es solo una parte)

**Context engineering**:
Diseñar qué entra en el contexto del agente, cuándo y cuánto: guías del proyecto, skills, MCP y subagentes.
_Evitar_: prompt engineering (es más estrecho)

**MCP**:
Model Context Protocol: un estándar abierto para conectar un agente con herramientas y datos externos; cada servidor MCP añade sus definiciones al contexto.
_Evitar_: plugin, conector

**Phase**:
Un paso de la software factory con una sola responsabilidad; en la práctica la ejecuta un agente local (`planner`, `implementer` o `reviewer`) y en la demo la dispara una etiqueta.
_Provisional_
_Evitar_: rol, etapa

**Orquestador**:
El proceso que llama a cada agente cuando ocurre un evento, lo sigue y gestiona sus errores. En la demo es GitHub Actions: poner una etiqueta `agent:*` en un issue lanza el agente de su phase.
_Evitar_: scheduler, coordinador

**Observabilidad**:
Medir la software factory entera, no una ejecución suelta: costes, tasa de éxito y qué enfoque funciona. La dan plataformas como Langfuse, LangSmith o la del proveedor del modelo; en la demo, la **Traza**.
_Evitar_: tracing, analítica

## Planificación

**Plan**:
El acuerdo entre la persona y el agente sobre qué construir y cómo, antes de escribir código; en la práctica sale del agente `planner`, que usa la skill `to-plan`, como propuestas numeradas que la persona acepta.
_Provisional_
_Evitar_: diseño, propuesta

**Spec**:
El documento que recoge las decisiones de un plan (problema, solución, historias de usuario y qué queda fuera) y que la phase Decompose corta en tickets.
_Evitar_: especificación, PRD, requisitos

**ADR**:
Un documento corto que registra una decisión de arquitectura, el contexto y las alternativas descartadas; vive en `docs/adr/` y no se reescribe, se sustituye por otro.
_Evitar_: decisión de diseño, acta

## Phases

**Triaje**:
La phase que lee los tickets, agrupa duplicados y decide si cada uno está listo para implementarse. Va en español, como **Agente**; en código, etiquetas y nombres de agente es `triage` (`agent:triage`, el agente `triager`).
_Provisional_
_Evitar_: Explore, exploración, Triage, Planner

**Decompose**:
La phase que corta una spec en una cola ordenada de tickets.
_Provisional_
_Evitar_: Planner

**Implement**:
La phase que construye un ticket en una rama y abre un pull request.
_Provisional_
_Evitar_: Implementer, QA

**Review**:
La phase que revisa un pull request, corrige lo que nadie tiene que decidir y deja a la persona solo las decisiones.
_Provisional_
_Evitar_: Reviewer

**Ship**:
El tramo final del flujo de la software factory, después de las phases: el pull request, el merge y el deploy.
_Provisional_
_Evitar_: delivery, release pipeline

**Control**:
La comprobación que decide si una tarea está hecha. Hay cuatro: estructural (la arquitectura hace que el error no se pueda escribir), determinista (tests, tipos, lint y e2e: pasa o falla, sin opinión), agéntico (otro agente revisa) y humano.
_Provisional_
_Evitar_: compuerta, gate, quality gate, control duro, control blando, control imposible

**Control humano**:
El punto en el que la software factory se para hasta que una persona actúa. El principal es aprobar y hacer el merge: en una spec, el pull request de la **Rama de spec** a `main`, que la software factory nunca mergea; en un ticket suelto, el pull request que la phase Review no deja al **Auto-merge**. También lo es un ticket que el triaje marca `needs-a-human` o un agente deja en `agent:blocked`; la **Traza** termina en él mientras espera.
_Provisional_
_Evitar_: human gate, compuerta humana, puerta humana, Release

**Pirámide de controles**:
El orden en que se colocan los **Control**es, del más barato y fiable al más caro: arquitectura (control estructural: el error no se puede escribir), análisis estático y verificación (control determinista), prosa (reglas y skills que otro agente comprueba: control agéntico) y revisión humana (control humano). La base es lo más barato; cada corrección que se repite baja un piso hacia ella.
_Provisional_
_Evitar_: trust pyramid, pirámide de confianza

**One-way door**:
Un cambio que revertir sus commits no deshace: deja una migración, datos guardados o una URL o un nombre del que otro depende. Siempre lo decide una persona. Su contrario, el que se deshace revirtiendo, es una **two-way door**.
_Evitar_: cambio irreversible, puerta de un solo sentido

**Evidencia**:
La prueba de lo que dice un agente: una captura del antes y el después, una reproducción o la salida de un comando. El triaje deja el antes y la review, el después.
_Evitar_: prueba visual, screenshot

**Auto-merge**:
El merge que hace GitHub sin una persona, cuando pasan los tests, en un pull request que la phase Review aprueba sin dejar decisiones y que no toca rutas de riesgo (workflows, migraciones, dependencias, API). Se decide por pull request, nunca por etiqueta.
_Provisional_
_Evitar_: automerge, merge automático, fusión automática

**Rama de spec**:
La rama `spec/<n>` donde se mergean los pull requests de los tickets de una spec; cada ticket se construye sobre ella, y al final llega a `main` en un único pull request.
_Provisional_
_Evitar_: feature branch, rama de feature, rama de integración

**Rama de solución**:
La rama `solucion`, donde se resuelven los ejercicios del workshop uno detrás de otro; cada agente deja en ella sus commits y un tag `solucion/<NN>-<agente>`. Quien se pierde crea su rama `paso/<NN>-<agente>` desde el tag del paso anterior, con `git switch -c` o con `/workshop-help`, y sigue desde ahí.
_Provisional_
_Evitar_: checkpoint, rama de checkpoint, rama de rescate
