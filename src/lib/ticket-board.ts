import type { AstroIntegration } from 'astro';

export const TICKET_BOARD_PATH = '/tablero';

/**
 * Mounts the ticket board at /tablero under `astro dev` only: the tickets are
 * each participant's local files, so the static build never has the board.
 */
export function ticketBoard(): AstroIntegration {
    return {
        name: 'bktbank-ticket-board',
        hooks: {
            'astro:config:setup': ({ command, injectRoute }) => {
                if (command !== 'dev') return;
                injectRoute({ pattern: TICKET_BOARD_PATH, entrypoint: './src/dev/tablero.astro' });
            },
        },
    };
}
