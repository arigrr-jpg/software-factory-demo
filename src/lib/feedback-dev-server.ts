import { execFile } from 'node:child_process';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { promisify } from 'node:util';
import { loadEnv, type Plugin } from 'vite';
import { fileFeedbackIssue, type RunCommand } from './feedback';

export const FEEDBACK_PATH = '/__feedback';
const MAX_BODY_BYTES = 64 * 1024;
const COOLDOWN_MS = 10_000;

const execFileAsync = promisify(execFile);
const runCommand: RunCommand = async (command, args) => (await execFileAsync(command, args)).stdout;

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

/**
 * Only the browser on this machine, on this dev server's own page, may file
 * an issue. The dev server listens on 0.0.0.0, and the issue is filed with
 * your own gh login, so a LAN visitor or another site must be refused.
 */
function isLocalSameOrigin(req: IncomingMessage): boolean {
    if (!LOOPBACK.has(req.socket.remoteAddress ?? '')) return false;
    const origin = req.headers.origin;
    const host = req.headers.host;
    if (!origin || !host) return false;
    try {
        const url = new URL(origin);
        return url.host === host && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    } catch {
        return false;
    }
}

function readJson(req: IncomingMessage): Promise<unknown> {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer) => {
            size += chunk.length;
            if (size > MAX_BODY_BYTES) {
                reject(new Error('Body too large'));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => {
            try {
                resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
            } catch {
                resolve(null);
            }
        });
        req.on('error', reject);
    });
}

function send(res: ServerResponse, status: number, body: object): void {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(body));
}

/**
 * Vite plugin for `astro dev` only (`apply: 'serve'`): never part of
 * `astro build`, so the static site has no feedback endpoint. It mounts
 * nothing unless PUBLIC_WORKSHOP_FEEDBACK=true.
 */
export function feedbackDevServer(): Plugin {
    let lastFiledAt = 0;
    return {
        name: 'bktbank-feedback-dev-server',
        apply: 'serve',
        configureServer(server) {
            const env = loadEnv(server.config.mode, server.config.envDir || server.config.root, 'PUBLIC_');
            if (env.PUBLIC_WORKSHOP_FEEDBACK !== 'true') return;
            server.middlewares.use(FEEDBACK_PATH, async (req, res) => {
                if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
                if (!isLocalSameOrigin(req)) return send(res, 403, { error: 'Feedback is only accepted from localhost.' });
                if (Date.now() - lastFiledAt < COOLDOWN_MS) {
                    return send(res, 429, { error: 'Wait a few seconds before filing another issue.' });
                }
                try {
                    const result = await fileFeedbackIssue(runCommand, await readJson(req));
                    if (result.status === 201) lastFiledAt = Date.now();
                    send(res, result.status, result);
                } catch (error) {
                    send(res, 500, { error: error instanceof Error ? error.message : String(error) });
                }
            });
        },
    };
}
