import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const TICKET_TYPES = ['feature', 'bug', 'chore'] as const;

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

// The triager's verdicts, with the factory's GitHub label names.
export const TICKET_LABELS = ['agent:implement', 'needs-a-human', 'agent:blocked'] as const;

/** The heading the triager agent appends its findings under. */
export const TRIAGE_HEADING = 'Triaje';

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
 * which the board shows) and the triage section.
 */
export function splitRenderedTicket(html: string): { description: string; triage?: string } {
    const withoutTitle = html.replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/, '').trim();
    const heading = new RegExp(`<h2\\b[^>]*>\\s*${TRIAGE_HEADING}\\s*</h2>`);
    const match = withoutTitle.match(heading);
    if (match?.index === undefined) return { description: withoutTitle };
    const triage = withoutTitle.slice(match.index + match[0].length).trim();
    return { description: withoutTitle.slice(0, match.index).trim(), triage: triage || undefined };
}

/** The list items under a `### <heading>` of the triage, up to the next heading. */
function triageListItems(triage: string, heading: string): string[] {
    const section = triage.split(new RegExp(`^###\\s+${heading}\\s*$`, 'm'))[1];
    if (section === undefined) return [];
    const list = section.split(/^#{1,3}\s/m)[0];
    return list.match(/^\s*(?:\d+\.|[-*])\s+\S.*$/gm) ?? [];
}

/**
 * True when the ticket's triage lists questions under `### Preguntas abiertas`
 * that no `### Respuestas` answers yet (the planner writes them there).
 * A lone item that starts with "Ninguna" is the triager saying there are none.
 */
export function hasOpenQuestions(body: string): boolean {
    const triage = body.split(new RegExp(`^##\\s+${TRIAGE_HEADING}\\s*$`, 'm'))[1];
    if (triage === undefined) return false;
    const questions = triageListItems(triage, 'Preguntas abiertas').filter((item) => !/^\s*(?:\d+\.|[-*])\s+Ninguna\b/i.test(item));
    return questions.length > triageListItems(triage, 'Respuestas').length;
}

/**
 * The prompts a participant runs in the agent for a ticket, usually one. A
 * Backlog ticket has none: it waits for the triage. After that, the ticket's own
 * `prompt` from the frontmatter wins, one or a list of alternatives; otherwise a ticket with open questions goes to
 * the planner, which asks them, and one without (or whose questions the planner
 * already answered) goes straight to the implementer. A ticket In Review goes to
 * the reviewer: the person runs each agent, none runs the next.
 */
export function ticketPrompts(ticket: { id: string; estado: TicketStatus; prompt?: string | string[]; body: string }): string[] {
    if (ticket.estado === 'backlog') return [];
    const own = [ticket.prompt ?? []].flat().map((prompt) => prompt.trim()).filter(Boolean);
    if (own.length > 0) return own;
    if (ticket.estado === 'in-review') return [`Usa el agente reviewer para revisar el ticket ${ticket.id}`];
    return hasOpenQuestions(ticket.body)
        ? [`Usa el agente planner para planificar el ticket ${ticket.id}`]
        : [`Usa el agente implementer para implementar el ticket ${ticket.id}`];
}
