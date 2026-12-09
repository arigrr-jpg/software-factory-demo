import type { SavingsGoal } from '../types/bank';

export interface UnassignedBalance {
    /** Balance not saved in any goal, in cents; never negative. */
    unassignedCents: number;
    /** True when the goals add up to more than the balance. */
    overAllocated: boolean;
}

/** Account balance minus what its goals hold; clamps to 0 and flags it when the goals exceed the balance. */
export function unassignedCents(balanceCents: number, goals: SavingsGoal[]): UnassignedBalance {
    const savedCents = goals.reduce((sum: number, goal: SavingsGoal): number => sum + goal.savedCents, 0);
    const remainder = balanceCents - savedCents;
    return remainder < 0 ? { unassignedCents: 0, overAllocated: true } : { unassignedCents: remainder, overAllocated: false };
}
