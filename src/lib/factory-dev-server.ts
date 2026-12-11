import { execFile } from 'node:child_process';
import type { IncomingMessage } from 'node:http';
import { promisify } from 'node:util';
import type { Plugin } from 'vite';
import { GitHubError, handleFactoryQuery, type GitHubClient } from './factory-trace';

export const FACTORY_DEV_PATH = '/__factory';

const execFileAsync = promisify(execFile);

/**
 * Reads through `gh api` as you, on origin's repo: gh fills `{owner}/{repo}`
 * from the git remote of the directory the dev server runs in.
 */
export function createGhClient(): GitHubClient {
    // Job logs carry ANSI colours, which gh refuses to print unless told to; tailLog strips them.
    const run = async (path: string, extra: string[] = []): Promise<string> => {
        try {
            const { stdout } = await execFileAsync('gh', ['api', ...extra, `repos/{owner}/{repo}/${path}`], { maxBuffer: 64 * 1024 * 1024 });
            return stdout;
        } catch (error) {
            const stderr = String((error as { stderr?: unknown }).stderr ?? '');
            throw new GitHubError(/HTTP 404/.test(stderr) ? 404 : 502, stderr || String(error));
        }
    };
    return {
        getJson: async (path) => JSON.parse(await run(path)) as unknown,
        getText: (path) => run(path, ['--allow-escape-sequences']),
    };
}

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

/** Only this machine: the dev server listens on 0.0.0.0 and reads GitHub with your gh login. */
function isLocal(req: IncomingMessage): boolean {
    return LOOPBACK.has(req.socket.remoteAddress ?? '');
}

/**
 * Vite plugin for `astro dev` only (`apply: 'serve'`): /__factory answers the
 * /factory-insights page as the Vercel function in `api/factory.ts` does in production.
 */
export function factoryDevServer(): Plugin {
    const client = createGhClient();
    return {
        name: 'bktbank-factory-dev-server',
        apply: 'serve',
        configureServer(server) {
            server.middlewares.use(FACTORY_DEV_PATH, async (req, res) => {
                const reply = (status: number, body: object): void => {
                    res.statusCode = status;
                    res.setHeader('Content-Type', 'application/json');
                    res.setHeader('Cache-Control', 'no-store');
                    res.end(JSON.stringify(body));
                };
                if (req.method !== 'GET') return reply(405, { error: 'Usa GET.' });
                if (!isLocal(req)) return reply(403, { error: 'Solo desde esta máquina.' });
                const { status, body } = await handleFactoryQuery(new URL(req.url ?? '/', 'http://localhost').searchParams, client);
                reply(status, body);
            });
        },
    };
}
