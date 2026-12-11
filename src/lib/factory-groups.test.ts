import { describe, expect, it } from 'vitest';
import { groupIssues, specOf } from './factory-groups';
import type { IssueSummary } from './factory-trace';

function issue(number: number, labels: string[] = []): IssueSummary {
    return {
        number,
        title: `Ticket ${number}`,
        url: `https://github.com/acme/bank/issues/${number}`,
        state: 'open',
        author: 'lucia',
        createdAt: '2026-12-11T12:00:00Z',
        closedAt: null,
        stateReason: null,
        labels,
        stage: 'Sin triaje',
        stageLabel: null,
    };
}

const numbers = (groups: ReturnType<typeof groupIssues>): [number | null, number[]][] =>
    groups.map((group) => [group.issue?.number ?? null, group.tickets.map((ticket) => ticket.number)]);

describe('specOf', () => {
    it('reads the spec from the spec:<n> label', () => {
        expect(specOf(issue(40, ['agent:queued', 'spec:36']))).toBe(36);
        expect(specOf(issue(40, ['agent:implement']))).toBeNull();
    });
});

describe('groupIssues', () => {
    it('nests a spec’s tickets under it, in filing order, where its newest member was', () => {
        const list = [issue(50), issue(39, ['spec:36']), issue(38, ['spec:36']), issue(37, ['spec:36']), issue(36, ['agent:implement-spec']), issue(30)];
        expect(numbers(groupIssues(list))).toEqual([
            [50, []],
            [36, [37, 38, 39]],
            [30, []],
        ]);
        expect(groupIssues(list)[1].spec).toBe(36);
    });

    it('still groups the tickets of a spec that is not in the list', () => {
        const groups = groupIssues([issue(41, ['spec:12']), issue(40), issue(13, ['spec:12'])]);
        expect(numbers(groups)).toEqual([
            [null, [13, 41]],
            [40, []],
        ]);
        expect(groups[0].spec).toBe(12);
    });

    it('leaves a spec with no tickets yet as a lone issue', () => {
        expect(groupIssues([issue(36, ['agent:implement-spec'])])).toEqual([{ issue: issue(36, ['agent:implement-spec']), spec: null, tickets: [] }]);
    });
});
