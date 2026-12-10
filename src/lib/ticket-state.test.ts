import { describe, expect, it } from 'vitest';
import { decodeBoardState, encodeBoardState, parseBoardState, ticketColumn, type TicketState } from './ticket-state';

describe('ticketColumn', () => {
    it.each([
        ['agent:explore', 'explorar'],
        ['agent:in-progress', 'en-curso'],
        ['needs-a-human', 'necesita-persona'],
        ['agent:blocked', 'bloqueado'],
        ['agent:implement', 'listo'],
    ] as const)('puts %s in %s', (etiqueta, column) => {
        expect(ticketColumn({ etiqueta, cerrado: false })).toBe(column);
    });

    it('puts every closed ticket in hecho, whatever its label', () => {
        expect(ticketColumn({ etiqueta: 'agent:implement', cerrado: true })).toBe('hecho');
    });
});

describe('board state links', () => {
    const states: TicketState[] = [
        { id: 'BKT-102', etiqueta: 'agent:implement', cerrado: false, exploracion: 'Se confirma en `formatIban` — «ñ» incluida.' },
        { id: 'BKT-105', etiqueta: 'agent:implement', cerrado: true, duplicado_de: 'BKT-102' },
    ];

    it('round-trips through the link encoding, accents included', () => {
        const encoded = encodeBoardState(states);
        expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
        expect(decodeBoardState(encoded)).toEqual(states);
    });

    it('returns nothing for a broken link', () => {
        expect(decodeBoardState('%%%')).toEqual([]);
    });
});

describe('parseBoardState', () => {
    it('drops entries with an unknown label or a missing id', () => {
        const json = JSON.stringify([
            { id: 'BKT-101', etiqueta: 'agent:explore' },
            { id: 'BKT-102', etiqueta: 'ready-to-implement' },
            { etiqueta: 'agent:blocked' },
            { id: 'BKT-103', etiqueta: 'agent:blocked', cerrado: 'yes', exploracion: 3 },
        ]);
        expect(parseBoardState(json)).toEqual([
            { id: 'BKT-101', etiqueta: 'agent:explore', cerrado: false },
            { id: 'BKT-103', etiqueta: 'agent:blocked', cerrado: false },
        ]);
    });

    it('returns nothing for invalid JSON or a non-array', () => {
        expect(parseBoardState('{')).toEqual([]);
        expect(parseBoardState('{"id":"BKT-101"}')).toEqual([]);
    });
});
