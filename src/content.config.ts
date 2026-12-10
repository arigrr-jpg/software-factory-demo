import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { resolveExercisesDir, TICKET_LABELS, TICKET_PRIORITIES, TICKET_STATUSES, TICKET_TYPES } from './lib/tickets';

// The workshop exercises, shown as tickets on /tablero.
const tickets = defineCollection({
    loader: glob({ pattern: '[0-9]*.md', base: resolveExercisesDir(process.cwd()) ?? 'exercises' }),
    schema: z.object({
        id: z.string().regex(/^BKT-\d+$/),
        tipo: z.enum(TICKET_TYPES),
        prioridad: z.enum(TICKET_PRIORITIES),
        temas: z.array(z.string()).default([]),
        estado: z.enum(TICKET_STATUSES).default('backlog'),
        etiquetas: z.array(z.enum(TICKET_LABELS)).default([]),
        duplicado_de: z.string().regex(/^BKT-\d+$/).optional(),
        prompt: z.string().optional(),
    }),
});

export const collections = { tickets };
