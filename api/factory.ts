/**
 * Vercel Function (GET /api/factory): the /factory-insights page reads the
 * software factory's trace through it. Read-only: tickets, their timelines,
 * the agent runs with their jobs and logs, and the metrics.
 *
 *   GET /api/factory              latest tickets and metrics
 *   GET /api/factory?issue=<n>    one ticket's trace
 *   GET /api/factory?job=<id>     the tail of a job's log
 *
 * Every request carries the workshop code in `X-Workshop-Code`, and the
 * function answers at most 120 a minute per instance, so a bot can't spend the
 * GitHub quota the factory's agents share (src/lib/factory-access.ts).
 *
 * Environment (Vercel project settings, never in the repo):
 *   FACTORY_GITHUB_TOKEN  fine-grained token, read-only: Actions, Issues, Pull requests, Metadata
 *   FACTORY_REPO          owner/repo (falls back to FEEDBACK_REPO)
 *   WORKSHOP_CODE         the code you give out in the room, shared with the feedback form
 */
import { checkFactoryAccess, createFactoryAccess, readWorkshopCode } from '../src/lib/factory-access.js';
import { createFetchClient, handleFactoryQuery, readFactoryConfig } from '../src/lib/factory-trace.js';

const config = readFactoryConfig(process.env);
const client = config ? createFetchClient(config) : null;
// Lives as long as the function instance: best effort across requests.
const access = createFactoryAccess(readWorkshopCode(process.env));

function json(status: number, body: object, cache: string): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': cache },
    });
}

export async function GET(request: Request): Promise<Response> {
    const denied = checkFactoryAccess(request, access);
    if (denied) return json(denied.status, denied.body, 'no-store');

    const { status, body } = await handleFactoryQuery(new URL(request.url).searchParams, client);
    // The CDN answers repeated polls for ten seconds, so a full room watching the page costs GitHub one call set.
    // Only URLs someone with the code asked for get cached, so a bot can't make new GitHub calls without it.
    const cache = status === 200 ? 'public, max-age=0, s-maxage=10, stale-while-revalidate=30' : 'no-store';
    return json(status, body, cache);
}
