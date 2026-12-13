import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BOARD_COLUMNS, hasOpenQuestions, resolveExercisesDir, splitRenderedTicket, ticketPrompts, ticketTitle } from './tickets';

describe('BOARD_COLUMNS', () => {
    it('follows the Jira Kanban board', () => {
        expect(BOARD_COLUMNS.map((column) => column.label)).toEqual(['Backlog', 'To Do', 'In Progress', 'In Review', 'Done']);
    });
});

describe('resolveExercisesDir', () => {
    it('prefers exercises/ next to the app', () => {
        expect(resolveExercisesDir('/repo', () => true)).toBe(join('/repo', 'exercises'));
    });

    it('falls back to the parent folder, as in the workshop repo', () => {
        const dir = resolveExercisesDir('/workshop/app', (path) => path === join('/workshop', 'exercises'));
        expect(dir).toBe(join('/workshop', 'exercises'));
    });

    it('returns undefined when there are no exercises', () => {
        expect(resolveExercisesDir('/repo', () => false)).toBeUndefined();
    });
});

describe('ticketTitle', () => {
    it('takes the first level-one heading', () => {
        expect(ticketTitle('\n# Bug: IBAN mal agrupado\n\n## Otro', 'x')).toBe('Bug: IBAN mal agrupado');
    });

    it('uses the fallback without a heading', () => {
        expect(ticketTitle('Sin título', 'BKT-999')).toBe('BKT-999');
    });
});

describe('splitRenderedTicket', () => {
    it('drops the title and splits off the triage', () => {
        const html = '<h1 id="t">T</h1>\n<p>Texto</p>\n<h2 id="triaje">Triaje</h2>\n<p>Hallazgos</p>';
        expect(splitRenderedTicket(html)).toEqual({ description: '<p>Texto</p>', triage: '<p>Hallazgos</p>' });
    });

    it('keeps the whole description when there is no triage', () => {
        expect(splitRenderedTicket('<h1>T</h1><p>Texto</p>')).toEqual({ description: '<p>Texto</p>' });
    });
});

const withQuestions = '# T\n\n## Triaje\n\n`agent:implement`\n\n### Preguntas abiertas\n\n1. ¿Qué formato?\n';

describe('hasOpenQuestions', () => {
    it('finds questions listed under the triage', () => {
        expect(hasOpenQuestions(withQuestions)).toBe(true);
    });

    it('is false without a triage, without the heading or with an empty list', () => {
        expect(hasOpenQuestions('# T\n\n### Preguntas abiertas\n\n1. ¿Fuera del triaje?')).toBe(false);
        expect(hasOpenQuestions('# T\n\n## Triaje\n\n`agent:implement`')).toBe(false);
        expect(hasOpenQuestions('# T\n\n## Triaje\n\n### Preguntas abiertas\n\n### Respuestas\n\n1. Sí')).toBe(false);
        expect(hasOpenQuestions('# T\n\n## Triaje\n\n### Preguntas abiertas\n\n1. Ninguna: el formato es el estándar.')).toBe(false);
    });

    it('is false once every question has its answer under Respuestas', () => {
        expect(hasOpenQuestions(`${withQuestions}\n### Respuestas\n\n1. ISO 8601.\n`)).toBe(false);
        expect(hasOpenQuestions(`${withQuestions}2. ¿Dónde?\n\n### Respuestas\n\n1. ISO 8601.\n`)).toBe(true);
    });
});

describe('ticketPrompts', () => {
    it('has none in the Backlog, which waits for the triage', () => {
        expect(ticketPrompts({ id: 'BKT-103', estado: 'backlog', body: withQuestions })).toEqual([]);
        expect(ticketPrompts({ id: 'BKT-103', estado: 'backlog', prompt: 'Algo', body: '' })).toEqual([]);
    });

    it('uses the ticket\'s own prompt', () => {
        expect(ticketPrompts({ id: 'BKT-101', estado: 'todo', prompt: '  Usa el agente triager para hacer el triaje del Backlog \n', body: '' })).toEqual([
            'Usa el agente triager para hacer el triaje del Backlog',
        ]);
    });

    it('keeps every prompt of a list, in order, as alternatives', () => {
        expect(ticketPrompts({ id: 'BKT-104', estado: 'todo', prompt: [' Uno ', '', 'Dos'], body: withQuestions })).toEqual(['Uno', 'Dos']);
    });

    it('sends a ticket with open questions to the planner', () => {
        expect(ticketPrompts({ id: 'BKT-103', estado: 'todo', prompt: '  ', body: withQuestions })).toEqual(['Usa el agente planner para planificar el ticket BKT-103']);
    });

    it('sends a ticket whose questions were answered to the implementer', () => {
        expect(ticketPrompts({ id: 'BKT-103', estado: 'in-progress', body: `${withQuestions}\n### Respuestas\n\n1. ISO 8601.\n` })).toEqual([
            'Usa el agente implementer para implementar el ticket BKT-103',
        ]);
    });

    it('sends a ticket In Review to the reviewer', () => {
        expect(ticketPrompts({ id: 'BKT-103', estado: 'in-review', body: '# T\n\n## Triaje\n\n`agent:implement`' })).toEqual([
            'Usa el agente reviewer para revisar el ticket BKT-103',
        ]);
    });

    it('sends a ticket without questions to the implementer', () => {
        expect(ticketPrompts({ id: 'BKT-103', estado: 'todo', body: '# T\n\n## Triaje\n\n`agent:implement`' })).toEqual([
            'Usa el agente implementer para implementar el ticket BKT-103',
        ]);
    });
});
