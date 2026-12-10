import type { AstroIntegration } from 'astro';

export const TICKET_BOARD_PATH = '/tablero';

/**
 * Mounts the ticket board at /tablero, in `astro dev` and in the static build.
 */
export function ticketBoard(): AstroIntegration {
    return {
        name: 'bktbank-ticket-board',
        hooks: {
            'astro:config:setup': ({ injectRoute }) => {
                injectRoute({ pattern: TICKET_BOARD_PATH, entrypoint: './src/dev/tablero.astro' });
            },
        },
    };
}
