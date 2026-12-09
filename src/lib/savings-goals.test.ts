import { describe, it, expect } from 'vitest';
import { goalProgress } from './savings-goals';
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
