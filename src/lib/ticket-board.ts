import type { AstroIntegration } from 'astro';

export const TICKET_BOARD_PATH = '/tablero';
export const FACTORY_TRACE_PATH = '/factory-insights';

/**
 * Mounts the ticket board at /tablero and the factory trace at /factory-insights, in
 * `astro dev` and in the static build.
 */
export function ticketBoard(): AstroIntegration {
    return {
        name: 'bktbank-ticket-board',
        hooks: {
            'astro:config:setup': ({ injectRoute }) => {
                injectRoute({ pattern: TICKET_BOARD_PATH, entrypoint: './src/dev/tablero.astro' });
                injectRoute({ pattern: FACTORY_TRACE_PATH, entrypoint: './src/dev/factory.astro' });
            },
        },
    };
}
