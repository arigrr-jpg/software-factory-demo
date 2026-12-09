import { describe, it, expect } from 'vitest';
import { goalProgress, savingsSplit, sortSavingsGoals, unassignedCents } from './savings-goals';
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

describe('goalProgress', () => {
    it('reports saved, percent and remaining for a goal in progress', () => {
        const result = goalProgress(goal({ targetCents: 300000, savedCents: 120000, deadline: null }), '2026-11-30');
        expect(result).toMatchObject({ savedCents: 120000, percent: 40, remainingCents: 180000, achieved: false });
    });

    it('floors the percent so the bar never shows 100 before the target', () => {
        expect(goalProgress(goal({ savedCents: 99999 }), '2026-01-11').percent).toBe(99);
    });

    it('marks a goal achieved when saved equals the target', () => {
        const result = goalProgress(goal({ savedCents: 100000 }), '2026-01-05');
        expect(result).toMatchObject({ percent: 100, remainingCents: 0, achieved: true });
    });

    it('caps percent at 100 and remaining at 0 above target, keeping the real saved amount', () => {
        const result = goalProgress(goal({ targetCents: 600000, savedCents: 620000 }), '2026-01-05');
        expect(result).toMatchObject({ savedCents: 620000, percent: 100, remainingCents: 0, achieved: true });
    });

    it.each([
        ['ahead', 50001, { status: 'ahead', diffCents: 1 }],
        ['on track', 50000, { status: 'on-track', diffCents: 0 }],
        ['behind', 40000, { status: 'behind', diffCents: 10000 }],
    ])('reports the pace %s with its diff', (_label: string, savedCents: number, pace: object) => {
        // 5 of 10 days elapsed → expected 50.000 cents
        expect(goalProgress(goal({ savedCents }), '2026-01-06').pace).toEqual(pace);
    });

    it('has no pace without a deadline', () => {
        expect(goalProgress(goal({ deadline: null, savedCents: 10 }), '2026-06-01').pace).toBeNull();
    });

    it('has no pace once achieved, even past the deadline', () => {
        expect(goalProgress(goal({ savedCents: 100000 }), '2026-02-01').pace).toBeNull();
    });

    it('is overdue when the deadline has passed without reaching the target', () => {
        expect(goalProgress(goal({ savedCents: 99999 }), '2026-01-12').pace).toBe('overdue');
    });

    it('is not overdue on the deadline itself', () => {
        expect(goalProgress(goal({ savedCents: 99999 }), '2026-01-11').pace).toEqual({ status: 'behind', diffCents: 1 });
    });

    it('rounds the expected amount to whole cents', () => {
        // 1 of 3 days elapsed: 100 × 1 / 3 = 33.33 → 33 cents expected
        const result = goalProgress(goal({ targetCents: 100, savedCents: 33, deadline: '2026-01-04' }), '2026-01-02');
        expect(result.pace).toEqual({ status: 'on-track', diffCents: 0 });
    });

    it('rounds half cents up', () => {
        // 1 of 2 days elapsed: 101 / 2 = 50.5 → 51 cents expected
        const result = goalProgress(goal({ targetCents: 101, savedCents: 50, deadline: '2026-01-03' }), '2026-01-02');
        expect(result.pace).toEqual({ status: 'behind', diffCents: 1 });
    });

    it('computes the seed figures for «Viaje a Japón» as of 2026-11-30', () => {
        const japan = goal({
            name: 'Viaje a Japón',
            targetCents: 300000,
            savedCents: 120000,
            startDate: '2026-06-01',
            deadline: '2027-06-30',
        });
        expect(goalProgress(japan, '2026-11-30')).toEqual({
            savedCents: 120000,
            percent: 40,
            remainingCents: 180000,
            achieved: false,
            pace: { status: 'behind', diffCents: 18579 },
        });
    });

    it('computes the seed figures for «Bicicleta nueva» as of 2026-11-30', () => {
        const bike = goal({
            name: 'Bicicleta nueva',
            targetCents: 90000,
            savedCents: 50000,
            startDate: '2026-09-01',
            deadline: '2027-03-01',
        });
        expect(goalProgress(bike, '2026-11-30').pace).toEqual({ status: 'ahead', diffCents: 5249 });
    });
});

describe('sortSavingsGoals', () => {
    const asOf = '2026-11-30';
    const ids = (goals: SavingsGoal[]): number[] => goals.map((g: SavingsGoal) => g.id);

    it('orders in-progress goals by deadline, earliest first', () => {
        const goals = [
            goal({ id: 1, name: 'A', deadline: '2027-06-30' }),
            goal({ id: 2, name: 'B', deadline: '2027-03-01' }),
            goal({ id: 3, name: 'C', deadline: '2026-12-31' }),
        ];
        expect(ids(sortSavingsGoals(goals, asOf))).toEqual([3, 2, 1]);
    });

    it('places in-progress goals without a deadline after dated ones', () => {
        const goals = [
            goal({ id: 1, name: 'A', deadline: null }),
            goal({ id: 2, name: 'B', deadline: '2030-01-01' }),
        ];
        expect(ids(sortSavingsGoals(goals, asOf))).toEqual([2, 1]);
    });

    it('places achieved goals last, whatever their deadline', () => {
        const goals = [
            goal({ id: 1, name: 'A', savedCents: 100000, deadline: '2026-01-11' }),
            goal({ id: 2, name: 'B', deadline: null }),
            goal({ id: 3, name: 'C', deadline: '2027-01-01' }),
        ];
        expect(ids(sortSavingsGoals(goals, asOf))).toEqual([3, 2, 1]);
    });

    it('breaks ties by name, then id', () => {
        const goals = [
            goal({ id: 4, name: 'Beta', deadline: '2027-01-01' }),
            goal({ id: 3, name: 'Alfa', deadline: '2027-01-01' }),
            goal({ id: 2, name: 'Alfa', deadline: '2027-01-01' }),
            goal({ id: 6, name: 'Zeta', savedCents: 100000 }),
            goal({ id: 5, name: 'Omega', savedCents: 100000 }),
            goal({ id: 8, name: 'Nube', deadline: null }),
            goal({ id: 7, name: 'Nube', deadline: null }),
        ];
        expect(ids(sortSavingsGoals(goals, asOf))).toEqual([2, 3, 4, 7, 8, 5, 6]);
    });

    it('orders achieved goals by name alone, whatever their deadline or input order', () => {
        const goals = [
            goal({ id: 1, name: 'A', savedCents: 100000, deadline: '2027-01-01' }),
            goal({ id: 2, name: 'B', savedCents: 100000, deadline: null }),
            goal({ id: 3, name: 'C', savedCents: 100000, deadline: '2026-06-01' }),
        ];
        expect(ids(sortSavingsGoals(goals, asOf))).toEqual([1, 2, 3]);
        expect(ids(sortSavingsGoals([...goals].reverse(), asOf))).toEqual([1, 2, 3]);
        expect(ids(sortSavingsGoals([goals[1], goals[2], goals[0]], asOf))).toEqual([1, 2, 3]);
    });

    it('breaks name ties in Spanish alphabetical order', () => {
        const goals = [
            goal({ id: 1, name: 'Zapatos', deadline: null }),
            goal({ id: 2, name: 'Árbol', deadline: null }),
            goal({ id: 3, name: 'bici', deadline: null }),
        ];
        expect(ids(sortSavingsGoals(goals, asOf))).toEqual([2, 3, 1]);
    });

    it('leaves the input array unmutated', () => {
        const goals = [
            goal({ id: 1, name: 'A', savedCents: 100000 }),
            goal({ id: 2, name: 'B', deadline: '2027-01-01' }),
        ];
        const snapshot = structuredClone(goals);
        const sorted = sortSavingsGoals(goals, asOf);
        expect(goals).toEqual(snapshot);
        expect(sorted).not.toBe(goals);
    });
});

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

describe('savingsSplit', () => {
    it('shares the bar by amount, goals in order and the unassigned balance last', () => {
        const goals = [goal({ id: 1, savedCents: 25000 }), goal({ id: 2, savedCents: 50000 })];
        const segments = savingsSplit(goals, { unassignedCents: 25000, overAllocated: false });
        expect(segments.map(({ goal: g, cents, percent }) => [g?.id ?? null, cents, percent])).toEqual([
            [1, 25000, 25],
            [2, 50000, 50],
            [null, 25000, 25],
        ]);
    });

    it('gives an over-allocated account an empty unassigned segment', () => {
        const segments = savingsSplit([goal({ savedCents: 100000 })], { unassignedCents: 0, overAllocated: true });
        expect(segments.map(({ cents, percent }) => [cents, percent])).toEqual([[100000, 100], [0, 0]]);
    });

    it('returns zero-width segments when there is nothing to split', () => {
        const segments = savingsSplit([goal({ savedCents: 0 })], { unassignedCents: 0, overAllocated: false });
        expect(segments.map(({ percent }) => percent)).toEqual([0, 0]);
    });
});
