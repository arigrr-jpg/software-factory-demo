/**
 * Validation shared by the "Proponer cambio" form and the /api/feedback
 * function (see workshop-feedback.ts). The `agent:triage` label starts
 * agent-triage.yml.
 */

export interface FeedbackInput {
    title: string;
    description: string;
    page: string;
}

export const FEEDBACK_LABEL = 'agent:triage';
const MAX_TITLE = 200;
export const MAX_DESCRIPTION = 20000;

/** Validates an untrusted request body. Returns the input or an error message. */
export function parseFeedback(body: unknown): FeedbackInput | string {
    if (typeof body !== 'object' || body === null) return 'Expected a JSON object.';
    const { title, description, page } = body as Record<string, unknown>;
    const t = typeof title === 'string' ? title.trim() : '';
    const d = typeof description === 'string' ? description.trim() : '';
    if (!t) return 'Give the feedback a title.';
    if (!d) return 'Say what happened.';
    if (t.length > MAX_TITLE) return `Keep the title under ${MAX_TITLE} characters.`;
    if (d.length > MAX_DESCRIPTION) return `Keep the description under ${MAX_DESCRIPTION} characters.`;
    return { title: t, description: d, page: typeof page === 'string' && page ? page : '/' };
}
