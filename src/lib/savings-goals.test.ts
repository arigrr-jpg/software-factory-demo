import { describe, it, expect } from 'vitest';
import { unassignedCents } from './savings-goals';
import type { SavingsGoal } from '../types/bank';

function goal(overrides: Partial<SavingsGoal> = {}): SavingsGoal {
    return {
        id: 1,
        accountId: 1,
        name: 'Meta',
        targetCents: 100000,
        savedCents: 0,
        startDate: '2026-01-01',
        deadline: '2026-01-11',
        ...overrides,
    };
}

describe('unassignedCents', () => {
    it('subtracts what the seed goals hold from the savings balance', () => {
        const goals: SavingsGoal[] = [
            goal({ id: 1, name: 'Viaje a Japón', savedCents: 120000 }),
            goal({ id: 2, name: 'Bicicleta nueva', savedCents: 50000 }),
            goal({ id: 3, name: 'Fondo de emergencia', savedCents: 600000 }),
        ];
        expect(unassignedCents(911250, goals)).toEqual({ unassignedCents: 141250, overAllocated: false });
    });

    it('returns 0 and flags over-allocation when the goals exceed the balance', () => {
        const goals: SavingsGoal[] = [goal({ id: 1, savedCents: 80000 }), goal({ id: 2, savedCents: 30000 })];
        expect(unassignedCents(100000, goals)).toEqual({ unassignedCents: 0, overAllocated: true });
    });

    it('leaves the whole balance unassigned when there are no goals', () => {
        expect(unassignedCents(911250, [])).toEqual({ unassignedCents: 911250, overAllocated: false });
    });

    it('is not over-allocated when the goals match the balance exactly', () => {
        expect(unassignedCents(100000, [goal({ savedCents: 100000 })])).toEqual({ unassignedCents: 0, overAllocated: false });
    });
});
