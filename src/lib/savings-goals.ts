import type { SavingsGoal } from '../types/bank';

export type SavingsGoalPaceStatus = 'ahead' | 'on-track' | 'behind';

export interface SavingsGoalPaceDiff {
    status: SavingsGoalPaceStatus;
    /** Absolute difference between saved and expected amounts, in cents. */
    diffCents: number;
}

export type SavingsGoalPace = SavingsGoalPaceDiff | 'overdue' | null;

export interface SavingsGoalProgress {
    savedCents: number;
    /** Whole percent saved of the target, floored and capped at 100 for the progress bar. */
    percent: number;
    remainingCents: number;
    achieved: boolean;
    pace: SavingsGoalPace;
}

const MS_PER_DAY = 86_400_000;

function dayNumber(isoDate: string): number {
    const [year, month, day] = isoDate.split('-').map(Number);
    return Date.UTC(year, month - 1, day) / MS_PER_DAY;
}

function goalPace(goal: SavingsGoal, asOf: string, achieved: boolean): SavingsGoalPace {
    if (goal.deadline === null || achieved) return null;
    if (asOf > goal.deadline) return 'overdue';

    const start = dayNumber(goal.startDate);
    const totalDays = dayNumber(goal.deadline) - start;
    const elapsedDays = Math.min(Math.max(dayNumber(asOf) - start, 0), totalDays);
    const expectedCents = totalDays > 0 ? Math.round((goal.targetCents * elapsedDays) / totalDays) : goal.targetCents;
    const diff = goal.savedCents - expectedCents;

    const status: SavingsGoalPaceStatus = diff > 0 ? 'ahead' : diff < 0 ? 'behind' : 'on-track';
    return { status, diffCents: Math.abs(diff) };
}

/** Progress and linear pace of a savings goal as of an ISO date. Pure and deterministic. */
export function goalProgress(goal: SavingsGoal, asOf: string): SavingsGoalProgress {
    const { savedCents, targetCents } = goal;
    const achieved = savedCents >= targetCents;
    const percent = Math.min(100, Math.floor((Math.max(savedCents, 0) * 100) / targetCents));

    return {
        savedCents,
        percent,
        remainingCents: Math.max(targetCents - savedCents, 0),
        achieved,
        pace: goalPace(goal, asOf, achieved),
    };
}

function compareText(a: string, b: string): number {
    return a < b ? -1 : a > b ? 1 : 0;
}

function sortGroup(goal: SavingsGoal, asOf: string): number {
    if (goalProgress(goal, asOf).achieved) return 2;
    return goal.deadline === null ? 1 : 0;
}

/** Orders goals by urgency: in-progress by deadline, then without deadline, then achieved. Does not mutate `goals`. */
export function sortSavingsGoals(goals: SavingsGoal[], asOf: string): SavingsGoal[] {
    return [...goals].sort((a: SavingsGoal, b: SavingsGoal): number => {
        const groupA = sortGroup(a, asOf);
        const group = groupA - sortGroup(b, asOf);
        if (group !== 0) return group;
        // Only dated in-progress goals order by deadline; every other tie goes straight to name, then id.
        if (groupA === 0 && a.deadline !== null && b.deadline !== null) {
            const byDeadline = compareText(a.deadline, b.deadline);
            if (byDeadline !== 0) return byDeadline;
        }
        return a.name.localeCompare(b.name, 'es') || a.id - b.id;
    });
}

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

export interface SavingsSplitSegment {
    /** The goal this segment shows, or null for the unassigned balance. */
    goal: SavingsGoal | null;
    /** Amount the segment holds, in cents; never negative. */
    cents: number;
    /** Share of the bar, 0–100. */
    percent: number;
}

/** One segment per goal, in order, then the unassigned balance; percents share out the bar by amount. */
export function savingsSplit(goals: SavingsGoal[], unassigned: UnassignedBalance): SavingsSplitSegment[] {
    const amounts: { goal: SavingsGoal | null; cents: number }[] = [
        ...goals.map((goal: SavingsGoal) => ({ goal, cents: Math.max(goal.savedCents, 0) })),
        { goal: null, cents: unassigned.unassignedCents },
    ];
    const totalCents = amounts.reduce((sum: number, amount: { cents: number }): number => sum + amount.cents, 0);
    return amounts.map(({ goal, cents }) => ({ goal, cents, percent: totalCents > 0 ? (cents * 100) / totalCents : 0 }));
}
