---
id: BKT-104
tipo: chore
prioridad: media
temas: [accesibilidad, outer-loop]
etiqueta: agent:explore
---

# Contraste AAA

La app cumple WCAG 2.1 AA: el suite de axe pasa sin violaciones en ambos modos. Con la regla de contraste reforzado de AAA (`color-contrast-enhanced`, 7:1 para texto normal) fallan unos 160 elementos: 63 en modo oscuro y 99 en modo claro, en todas las páginas. Deja que el agente baje esa cifra en un outer loop hasta llegar a cero.

**El loop**
1. El spec de contraste AAA lista los elementos que fallan, con página, modo y selector.
2. El agente ajusta los tokens de `src/styles/global.css` o las clases de los componentes.
3. Vuelve a ejecutar el spec y el suite completo de accesibilidad.
4. Sale con 0 violaciones en ambos modos. Umbrales intermedios: primero menos de 50, luego 0.

**Criterios**
- Un spec nuevo en `e2e-tests/` que pasa axe con la etiqueta `wcag2aaa` en todas las páginas (inicio, cuenta, tarjetas, acerca de y 404) y en ambos modos.
- Los cambios de color van a los tokens de `global.css` antes que a clases sueltas; `style.instructions.md` se actualiza si cambia un token.
- El naranja sigue siendo el único acento. Si llegar a 7:1 obliga a cambiar su tono, el agente lo propone y una persona lo decide en el human gate.
- `npm run check`, `npm run build` y `npm run test:e2e` pasan al terminar, incluido el suite AA de siempre.

**Para comentar**
Aquí cada arreglo tiene una respuesta correcta que la herramienta mide, salvo una: el tono de la marca. ¿Qué otras decisiones aparecen dentro de un loop que parece mecánico?
