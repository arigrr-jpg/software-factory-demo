import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const TICKET_TYPES = ['feature', 'bug', 'chore'] as const;
export const TICKET_PRIORITIES = ['alta', 'media', 'baja'] as const;

// The board's columns, as in Jira's Kanban board. A ticket moves through
// them; its labels say what to do with it and never pick the column.
export const BOARD_COLUMNS = [
    { id: 'backlog', label: 'Backlog' },
    { id: 'todo', label: 'To Do' },
    { id: 'in-progress', label: 'In Progress' },
    { id: 'in-review', label: 'In Review' },
    { id: 'done', label: 'Done' },
] as const;
export type TicketStatus = (typeof BOARD_COLUMNS)[number]['id'];
export const TICKET_STATUSES = BOARD_COLUMNS.map((column) => column.id) as [TicketStatus, ...TicketStatus[]];

// The explorer's verdicts, with the factory's GitHub label names.
export const TICKET_LABELS = ['agent:implement', 'needs-a-human', 'agent:blocked'] as const;

/** The heading the explorer agent appends its findings under. */
export const EXPLORATION_HEADING = 'Exploración';

/**
 * The exercises sit next to the app here and one level up in the workshop
 * repo, where the app lives under `app/`.
 */
export function resolveExercisesDir(appRoot: string, exists: (path: string) => boolean = existsSync): string | undefined {
    return [join(appRoot, 'exercises'), join(appRoot, '..', 'exercises')].find(exists);
}

export function ticketTitle(body: string, fallback: string): string {
    const heading = body.match(/^#\s+(.+)$/m);
    return heading ? heading[1].trim() : fallback;
}

/**
 * Splits a ticket's rendered HTML into the description (without the title,
 * which the board shows) and the exploration section.
 */
export function splitRenderedTicket(html: string): { description: string; exploration?: string } {
    const withoutTitle = html.replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/, '').trim();
    const heading = new RegExp(`<h2\\b[^>]*>\\s*${EXPLORATION_HEADING}\\s*</h2>`);
    const match = withoutTitle.match(heading);
    if (match?.index === undefined) return { description: withoutTitle };
    const exploration = withoutTitle.slice(match.index + match[0].length).trim();
    return { description: withoutTitle.slice(0, match.index).trim(), exploration: exploration || undefined };
}

/**
 * The prompt a participant runs in the agent for a ticket: its own `prompt`
 * from the frontmatter, or else one that asks Copilot's planner agent to plan it.
 */
export function ticketPrompt(id: string, prompt?: string): string {
    return prompt?.trim() || `Usa el agente planner para planificar el ticket ${id}`;
}
