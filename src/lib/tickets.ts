import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const TICKET_TYPES = ['feature', 'bug', 'chore'] as const;
export const TICKET_PRIORITIES = ['alta', 'media', 'baja'] as const;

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

/** The raw Markdown of the `## Exploración` section, without its heading. */
export function ticketExploration(body: string): string | undefined {
    const match = body.match(new RegExp(`^##\\s+${EXPLORATION_HEADING}\\s*$`, 'm'));
    if (match?.index === undefined) return undefined;
    const section = body.slice(match.index + match[0].length).trim();
    return section || undefined;
}

/**
 * Splits a ticket's rendered HTML into the description (without the title,
 * which the card shows) and the exploration section.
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
