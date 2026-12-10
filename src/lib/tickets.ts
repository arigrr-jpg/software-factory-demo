import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const TICKET_TYPES = ['feature', 'bug', 'chore'] as const;
export const TICKET_PRIORITIES = ['alta', 'media', 'baja'] as const;

// A ticket starts without a label: running the explorer agent is what
// `agent:explore` does on GitHub.
export const TICKET_LABELS = ['agent:in-progress', 'needs-a-human', 'agent:blocked', 'agent:implement', 'agent:review'] as const;
export type TicketLabel = (typeof TICKET_LABELS)[number];

export const BOARD_COLUMNS = [
    { id: 'sin-explorar', label: 'Sin explorar' },
    { id: 'necesita-persona', label: 'Necesita persona' },
    { id: 'bloqueado', label: 'Bloqueado' },
    { id: 'listo', label: 'Listo para implementar' },
    { id: 'en-curso', label: 'En curso' },
    { id: 'en-revision', label: 'En revisión' },
    { id: 'hecho', label: 'Hecho' },
] as const;
export type BoardColumn = (typeof BOARD_COLUMNS)[number]['id'];

const COLUMN_BY_LABEL: Record<TicketLabel, BoardColumn> = {
    'agent:in-progress': 'en-curso',
    'needs-a-human': 'necesita-persona',
    'agent:blocked': 'bloqueado',
    'agent:implement': 'listo',
    'agent:review': 'en-revision',
};

/** The heading the explorer agent appends its findings under. */
export const EXPLORATION_HEADING = 'Exploración';

export function ticketColumn(ticket: { etiqueta?: TicketLabel; cerrado: boolean }): BoardColumn {
    if (ticket.cerrado) return 'hecho';
    return ticket.etiqueta ? COLUMN_BY_LABEL[ticket.etiqueta] : 'sin-explorar';
}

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

/** The text a participant pastes into the agent. */
export function ticketPrompt(id: string, body: string): string {
    return `Ticket ${id}\n\n${body.trim()}\n`;
}
