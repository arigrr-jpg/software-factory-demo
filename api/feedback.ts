/**
 * Vercel Function (POST /api/feedback): files workshop proposals as GitHub
 * issues labelled `agent:explore`. Vercel deploys every file in the root
 * `api/` folder as a function next to the static site; Astro ignores it.
 *
 * Environment (Vercel project settings, never in the repo):
 *   FEEDBACK_GITHUB_TOKEN  fine-grained token, Issues: write on FEEDBACK_REPO only
 *   FEEDBACK_REPO          owner/repo
 *   WORKSHOP_CODE          the code you give out in the room
 * PUBLIC_WORKSHOP_FEEDBACK=true at build time shows the button that posts here.
 */
import { createRateLimiter, handleWorkshopFeedback, readWorkshopConfig } from '../src/lib/workshop-feedback.js';

// Lives as long as the function instance: best effort across requests.
const limiter = createRateLimiter();

export async function POST(request: Request): Promise<Response> {
    return handleWorkshopFeedback(request, {
        config: readWorkshopConfig(process.env),
        fetch,
        now: Date.now,
        limiter,
    });
}
