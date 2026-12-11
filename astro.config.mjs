// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { feedbackDevServer } from './src/lib/feedback-dev-server.ts';
import { factoryDevServer } from './src/lib/factory-dev-server.ts';
import { ticketBoard } from './src/lib/ticket-board.ts';

// https://astro.build/config
export default defineConfig({
  output: 'static',

  // ticketBoard mounts /tablero and /factory-insights.
  integrations: [ticketBoard()],

  vite: {
    // feedbackDevServer and factoryDevServer apply to `astro dev` only, never to the static build.
    plugins: [tailwindcss(), feedbackDevServer(), factoryDevServer()],
  },

  server: {
    host: '0.0.0.0',
  },

  // No Astro dev toolbar in `astro dev`.
  devToolbar: {
    enabled: false,
  },
});
