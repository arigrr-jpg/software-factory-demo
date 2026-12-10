import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BOARD_COLUMNS, resolveExercisesDir, splitRenderedTicket, ticketPrompt, ticketTitle } from './tickets';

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
    it('drops the title and splits off the exploration', () => {
        const html = '<h1 id="t">T</h1>\n<p>Texto</p>\n<h2 id="exploración">Exploración</h2>\n<p>Hallazgos</p>';
        expect(splitRenderedTicket(html)).toEqual({ description: '<p>Texto</p>', exploration: '<p>Hallazgos</p>' });
    });

    it('keeps the whole description when there is no exploration', () => {
        expect(splitRenderedTicket('<h1>T</h1><p>Texto</p>')).toEqual({ description: '<p>Texto</p>' });
    });
});

describe('ticketPrompt', () => {
    it('uses the ticket\'s own prompt', () => {
        expect(ticketPrompt('BKT-101', '  Usa el agente explorer para explorar los tickets \n')).toBe('Usa el agente explorer para explorar los tickets');
    });

    it('asks the planner to plan the ticket by default', () => {
        expect(ticketPrompt('BKT-103')).toBe('Usa el agente planner para planificar el ticket BKT-103');
        expect(ticketPrompt('BKT-103', '  ')).toBe('Usa el agente planner para planificar el ticket BKT-103');
    });
});
