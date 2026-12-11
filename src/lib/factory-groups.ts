// Groups the Factory Insights ticket list by spec: `agent-implement-spec.yml`
// labels each ticket it decomposes a spec into `spec:<n>`, so the list shows the
// spec with its tickets nested under it. Pure and dependency-free: the page's
// script imports it.

import type { IssueSummary } from './factory-trace';

export interface IssueGroup {
    /** The issue shown at the top: the spec, a lone ticket, or null when the spec is not in the list. */
    issue: IssueSummary | null;
    /** The spec's number when the group holds its tickets, else null. */
    spec: number | null;
    /** The spec's tickets, in the order they were filed (their position in the spec). */
    tickets: IssueSummary[];
}

/** The `<n>` of a ticket's `spec:<n>` label, or null when it belongs to no spec. */
export function specOf(issue: IssueSummary): number | null {
    for (const label of issue.labels) {
        const match = /^spec:(\d+)$/.exec(label);
        if (match) return Number(match[1]);
    }
    return null;
}

/**
 * Nests each spec's tickets under the spec. A group takes the place of its first
 * member in `issues` (newest first), so the list keeps its order; a spec missing
 * from the list still groups its tickets, under its number alone.
 */
export function groupIssues(issues: IssueSummary[]): IssueGroup[] {
    const ticketsBySpec = new Map<number, IssueSummary[]>();
    for (const issue of issues) {
        const spec = specOf(issue);
        if (spec !== null && spec !== issue.number) ticketsBySpec.set(spec, [...(ticketsBySpec.get(spec) ?? []), issue]);
    }

    const groups: IssueGroup[] = [];
    const placed = new Set<number>();
    for (const issue of issues) {
        const ownSpec = ticketsBySpec.has(issue.number) ? issue.number : null;
        const parentSpec = specOf(issue);
        const spec = ownSpec ?? (parentSpec !== null && ticketsBySpec.has(parentSpec) && parentSpec !== issue.number ? parentSpec : null);
        if (spec === null) {
            groups.push({ issue, spec: null, tickets: [] });
            continue;
        }
        if (placed.has(spec)) continue;
        placed.add(spec);
        const tickets = [...(ticketsBySpec.get(spec) ?? [])].sort((a, b) => a.number - b.number);
        groups.push({ issue: issues.find((candidate) => candidate.number === spec) ?? null, spec, tickets });
    }
    return groups;
}
