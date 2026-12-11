/**
 * Vercel Function (GET /api/factory): the /factory-insights page reads the software
 * factory's trace through it. Read-only: tickets, their timelines, the agent
 * runs with their jobs and logs, and the metrics.
 *
 *   GET /api/factory              latest tickets and metrics
 *   GET /api/factory?issue=<n>    one ticket's trace
 *   GET /api/factory?job=<id>     the tail of a job's log
 *
 * Environment (Vercel project settings, never in the repo):
 *   FACTORY_GITHUB_TOKEN  fine-grained token, read-only: Actions, Issues, Pull requests, Metadata
 *   FACTORY_REPO          owner/repo (falls back to FEEDBACK_REPO)
 */
import { createFetchClient, handleFactoryQuery, readFactoryConfig } from '../src/lib/factory-trace.js';

const config = readFactoryConfig(process.env);
const client = config ? createFetchClient(config) : null;

export async function GET(request: Request): Promise<Response> {
    const params = new URL(request.url).searchParams;
    const { status, body } = await handleFactoryQuery(params, client);
    // The CDN answers repeated polls for ten seconds, so a full room watching the page costs GitHub one call set.
    const cache = status === 200 ? 'public, max-age=0, s-maxage=10, stale-while-revalidate=30' : 'no-store';
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': cache },
    });
}
