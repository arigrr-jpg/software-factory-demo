import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveExercisesDir, splitRenderedTicket, ticketExploration, ticketPrompt, ticketTitle } from './tickets';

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

describe('ticketExploration', () => {
    it('returns the section under ## Exploración', () => {
        expect(ticketExploration('# T\n\nTexto\n\n## Exploración\n\n`easy-call`: claro.\n')).toBe('`easy-call`: claro.');
    });

    it('is undefined before the ticket is explored', () => {
        expect(ticketExploration('# T\n\n## Criterios\n')).toBeUndefined();
        expect(ticketExploration('# T\n\n## Exploración\n\n')).toBeUndefined();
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
    it('prefixes the body with the ticket id', () => {
        expect(ticketPrompt('BKT-102', '\n# Bug\n\nTexto\n\n')).toBe('Ticket BKT-102\n\n# Bug\n\nTexto\n');
    });
});
