import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// The /api/factory function isn't part of `astro preview`: every test mocks it.
const overview = {
    issues: [
        { number: 65, title: 'Los importes negativos se ven sin el signo menos', url: 'https://github.com/acme/bank/issues/65', state: 'open', author: 'lucia', createdAt: '2026-12-11T12:05:00Z', closedAt: null, stateReason: null, labels: ['needs-a-human'], stage: 'Necesita una persona', stageLabel: { name: 'needs-a-human', color: 'D93F0B' } },
        { number: 47, title: 'Mostrar las huchas', url: 'https://github.com/acme/bank/issues/47', state: 'closed', author: 'lucia', createdAt: '2026-12-09T10:57:54Z', closedAt: '2026-12-09T11:24:21Z', stateReason: 'completed', labels: [], stage: 'Hecho', stageLabel: null },
    ],
    metrics: {
        tickets: { open: 1, closed: 1, byStage: [{ stage: 'Hecho', count: 1 }, { stage: 'Necesita una persona', count: 1 }] },
        leadTime: { medianMs: 1_587_000, count: 1 },
        agents: [
            { agent: 'Triaje', total: 2, success: 2, failure: 0, running: 0, medianDurationMs: 166_000, totalDurationMs: 332_000 },
            { agent: 'Revisión', total: 3, success: 2, failure: 1, running: 0, medianDurationMs: 324_000, totalDurationMs: 972_000 },
            { agent: 'Tests', total: 4, success: 3, failure: 1, running: 0, medianDurationMs: 240_000, totalDurationMs: 960_000 },
        ],
        pullRequests: { total: 4, merged: 2, closedUnmerged: 1, open: 1 },
    },
};

const trace = {
    issue: overview.issues[1],
    pullRequests: [{ number: 59, title: 'Mostrar las huchas', url: 'https://github.com/acme/bank/pull/59', state: 'merged', branch: 'agent/spec-36-ticket-47-101', mergedAt: '2026-12-09T11:40:00Z' }],
    summary: { leadTimeMs: 1_587_000, agentTimeMs: 730_000, runCount: 2, failedRuns: 0 },
    runs: [
        {
            id: 101, agent: 'Implementación de spec', workflow: 'Agent — Implement A Spec', title: 'Implement spec #36 · agent:implement-spec', event: 'issues',
            status: 'completed', conclusion: 'success', startedAt: '2026-12-09T11:17:37Z', durationMs: 415_000, url: 'https://github.com/acme/bank/actions/runs/101',
            jobs: [{ id: 9001, name: 'implement', status: 'completed', conclusion: 'success', startedAt: '2026-12-09T11:18:00Z', durationMs: 360_000, url: 'https://github.com/acme/bank/actions/runs/101/job/9001', steps: [{ name: 'Run Claude', conclusion: 'success', durationMs: 300_000 }] }],
        },
        {
            id: 102, agent: 'Revisión', workflow: 'Agent — Review A Pull Request', title: 'Review PR #59 · agent:review', event: 'pull_request',
            status: 'completed', conclusion: 'success', startedAt: '2026-12-09T11:24:20Z', durationMs: 315_000, url: 'https://github.com/acme/bank/actions/runs/102', jobs: [],
        },
    ],
    events: [
        { at: '2026-12-09T10:57:54Z', kind: 'created', title: 'Mostrar las huchas', actor: 'lucia' },
        { at: '2026-12-09T10:57:55Z', kind: 'label-added', title: 'agent:queued', color: 'FEF2C0' },
        { at: '2026-12-09T11:18:23Z', kind: 'label-added', title: 'agent:in-progress', color: 'FBCA04' },
        { at: '2026-12-09T11:24:00Z', kind: 'label-removed', title: 'agent:in-progress', color: 'FBCA04' },
        { at: '2026-12-09T11:24:10Z', kind: 'label-added', title: 'needs-a-human', color: 'D93F0B' },
        { at: '2026-12-09T11:17:37Z', kind: 'run', title: 'Implementación de spec', runId: 101, url: 'https://github.com/acme/bank/actions/runs/101' },
        { at: '2026-12-09T11:24:16Z', kind: 'pr-linked', title: '#59 Mostrar las huchas', url: 'https://github.com/acme/bank/pull/59' },
        { at: '2026-12-09T11:24:20Z', kind: 'run', title: 'Revisión', runId: 102, url: 'https://github.com/acme/bank/actions/runs/102' },
        { at: '2026-12-09T11:29:27Z', kind: 'comment', title: 'Standards: PASS', pr: 59, url: 'https://github.com/acme/bank/pull/59#c' },
        { at: '2026-12-09T11:40:00Z', kind: 'merged', title: 'Mergeado', pr: 59 },
    ],
};

// A ticket the triage stopped: the trace ends on the Control humano.
const stopped = {
    issue: overview.issues[0],
    pullRequests: [],
    summary: { leadTimeMs: null, agentTimeMs: 170_000, runCount: 1, failedRuns: 0 },
    runs: [
        {
            id: 201, agent: 'Triaje', workflow: 'Agent — Triage The Tickets', title: 'Triage #65 · agent:triage', event: 'issues',
            status: 'completed', conclusion: 'success', startedAt: '2026-12-11T12:05:18Z', durationMs: 170_000, url: 'https://github.com/acme/bank/actions/runs/201', jobs: [],
        },
    ],
    events: [
        { at: '2026-12-11T12:05:00Z', kind: 'created', title: 'Los importes negativos se ven sin el signo menos' },
        { at: '2026-12-11T12:05:16Z', kind: 'label-added', title: 'agent:triage', color: '5319E7' },
        { at: '2026-12-11T12:05:18Z', kind: 'run', title: 'Triaje', runId: 201 },
        { at: '2026-12-11T12:07:53Z', kind: 'comment', title: "needs-a-human: I couldn't reproduce it.", runId: 201, url: 'https://github.com/acme/bank/issues/65#c' },
        { at: '2026-12-11T12:07:56Z', kind: 'label-added', title: 'needs-a-human', color: 'D93F0B' },
    ],
};

async function mockFactory(page: Page): Promise<void> {
    await page.route('**/api/factory**', async (route) => {
        const url = new URL(route.request().url());
        if (url.searchParams.get('job') === '9001') return route.fulfill({ json: { text: 'Run Claude\nDone: PR opened', truncated: false } });
        if (url.searchParams.get('issue') === '47') return route.fulfill({ json: trace });
        if (url.searchParams.get('issue') === '65') return route.fulfill({ json: stopped });
        return route.fulfill({ json: overview });
    });
}

test.describe('Factory trace', () => {
    test('shows the metrics and the tickets, and is linked from the board', async ({ page }) => {
        await mockFactory(page);
        await page.goto('/tablero');
        await page.getByTestId('board-factory-link').click();
        await expect(page.getByRole('heading', { level: 1, name: 'Factory Insights' })).toBeVisible();
        await expect(page.getByTestId('metric-yield')).toHaveText('100 %');
        await expect(page.getByTestId('metric-yield-detail')).toHaveText('1 entregados · 0 descartados · 1 abiertos');
        await expect(page.getByTestId('metric-human')).toHaveText('50 %');
        await expect(page.getByTestId('metric-human-detail')).toHaveText('1 de 2 tickets · 1 espera ahora');
        await expect(page.getByTestId('metric-lead')).toHaveText('26 min 27 s');
        await expect(page.getByTestId('metric-prs-discarded')).toHaveText('1');
        await expect(page.getByTestId('metric-prs-detail')).toHaveText('de 4 PRs de agentes · 2 mergeados · 1 abierto');
        await expect(page.getByTestId('metric-agent-Revisión')).toContainText('16 min 12 s en total');
        // CI goes apart from the agents.
        await expect(page.getByTestId('metric-ci-Tests')).toContainText('4 ejecuciones · 1 fallo');
        await expect(page.getByTestId('metric-agent-Tests')).toHaveCount(0);
        await expect(page.getByTestId('metric-agent-Revisión')).toContainText('67%');
        await expect(page.getByTestId('metric-agent-Revisión')).toContainText('3 ejecuciones · 1 fallo');
        await expect(page.getByTestId('metric-agent-Revisión')).toContainText('2 con éxito (67 %)');
        await expect(page.getByTestId('metric-duration-Revisión')).toContainText('5 min 24 s');
        await expect(page.getByTestId('metric-stage-Necesita una persona')).toContainText('1');
        const stage = page.getByTestId('factory-issue-65').locator('code', { hasText: 'needs-a-human' });
        await expect(stage).toHaveCSS('border-top-color', 'rgb(217, 63, 11)');
        await expect(page.getByTestId('factory-issue-47')).toContainText('Hecho');
        await expect(page.getByTestId('factory-status')).toContainText('Actualizado');
    });

    test('nests a spec’s tickets under the spec', async ({ page }) => {
        const ticket = (number: number, state: string, labels: string[]): Record<string, unknown> => ({ ...overview.issues[1], number, title: `Paso ${number}`, url: `https://github.com/acme/bank/issues/${number}`, state, labels });
        const issues = [ticket(38, 'open', ['spec:36', 'agent:queued']), ticket(37, 'closed', ['spec:36']), { ...ticket(36, 'open', ['agent:implement-spec']), title: 'Huchas de ahorro' }, overview.issues[1]];
        await page.route('**/api/factory**', (route) => route.fulfill({ json: { ...overview, issues } }));
        await page.goto('/factory-insights');
        const spec = page.getByTestId('factory-spec-36');
        await expect(spec.getByTestId('factory-issue-36')).toContainText('Spec · 2 tickets · 1 hecho');
        await expect(page.getByTestId('factory-issues').locator(':scope > li')).toHaveCount(2);
        // Folded: only the spec shows until it is unfolded.
        const toggle = spec.getByTestId('factory-spec-36-toggle');
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await expect(spec.getByTestId('factory-issue-37')).toBeHidden();
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        await expect(spec.getByRole('list', { name: 'Tickets de la spec #36' }).getByRole('button')).toHaveText([/#37/, /#38/]);
        await toggle.click();
        await expect(spec.getByTestId('factory-issue-37')).toBeHidden();

        // A link to one of its tickets unfolds the spec.
        await page.goto('/factory-insights#38');
        await expect(page.getByTestId('factory-issue-38')).toBeVisible();
        await expect(page.getByTestId('factory-issue-38')).toHaveAttribute('aria-current', 'true');
    });

    test('follows a ticket through its runs, jobs and logs', async ({ page }) => {
        await mockFactory(page);
        await page.goto('/factory-insights');
        await page.getByTestId('factory-issue-47').click();
        await expect(page).toHaveURL(/#47$/);

        const panel = page.getByTestId('factory-trace');
        await expect(panel.getByRole('heading', { name: '#47 Mostrar las huchas' })).toBeVisible();
        await expect(panel.getByTestId('trace-summary')).toContainText('26 min 27 s');
        await expect(panel.getByTestId('trace-efficiency')).toContainText('La factory trabajó');
        await expect(panel.getByTestId('trace-headline')).toHaveText('Terminado');
        // Steps, one line for the labels (agent:in-progress left out), the comment and the merge.
        const items = panel.getByTestId('trace-timeline').locator(':scope > li');
        await expect(items).toHaveCount(7);
        await expect(items.nth(0)).toContainText('Ticket abierto');
        await expect(items.nth(0)).not.toContainText('lucia');
        await expect(items.nth(1)).toHaveAttribute('data-kind', 'labels');
        await expect(panel.getByTestId('trace-timeline')).not.toContainText('agent:in-progress');
        await expect(panel.locator('code', { hasText: 'needs-a-human' })).toHaveCSS('border-top-color', 'rgb(217, 63, 11)');
        await expect(panel.getByTestId('trace-run-101')).toContainText('Agente implementer (spec)');
        await expect(panel.getByTestId('trace-run-101')).toContainText('Hecho');
        await expect(items.nth(3)).toContainText('Pull request #59');
        await expect(panel.locator('li[data-kind="comment"]')).toContainText('Standards: PASS');
        await expect(items.nth(6)).toContainText('PR #59 mergeada');

        await panel.getByTestId('trace-run-101').getByText('Jobs y logs (1)').click();
        await panel.getByTestId('job-log-9001').click();
        await expect(panel.getByTestId('job-log-output-9001')).toContainText('Done: PR opened');
    });

    test('opens a ticket straight from the link the feedback form gives', async ({ page }) => {
        await mockFactory(page);
        await page.goto('/factory-insights#47');
        await expect(page.getByTestId('factory-issue-47')).toHaveAttribute('aria-current', 'true');
        await expect(page.getByTestId('trace-run-102')).toContainText('Agente reviewer');

        // The tickets box hugs its scrolling list instead of stretching to the trace's height.
        const box = await page.getByTestId('factory-issues-box').boundingBox();
        const list = await page.getByTestId('factory-issues').boundingBox();
        expect(box && list && box.y + box.height - (list.y + list.height)).toBeLessThan(24);
    });

    test('marks where a person has to act, and what the agent decided', async ({ page }) => {
        await mockFactory(page);
        await page.goto('/factory-insights#65');
        const panel = page.getByTestId('factory-trace');
        await expect(panel.getByTestId('trace-headline')).toHaveText('Hace falta una persona');
        await expect(panel.locator('li[data-kind="decision"]')).toContainText('Necesita a una persona antes de seguir');
        await expect(panel.locator('li[data-kind="decision"]')).toContainText("I couldn't reproduce it.");
        const gate = panel.getByTestId('trace-gate');
        await expect(gate).toContainText('Control humano');
        await expect(gate.locator('code', { hasText: 'agent:implement' })).toHaveCSS('border-top-color', 'rgb(83, 25, 231)');
        await expect(gate.getByRole('link', { name: 'Ir al ticket' })).toHaveAttribute('href', 'https://github.com/acme/bank/issues/65');
    });

    test('asks for the workshop code, then sends it and remembers it', async ({ page }) => {
        const codes: (string | undefined)[] = [];
        await page.route('**/api/factory**', async (route) => {
            const code = route.request().headers()['x-workshop-code'];
            codes.push(code);
            if (code !== 'naranja-42') return route.fulfill({ status: 401, json: { error: 'Escribe el código del workshop para ver Factory Insights.', needsCode: true } });
            return route.fulfill({ json: overview });
        });
        await page.goto('/factory-insights');
        const form = page.getByTestId('factory-code-form');
        await expect(form).toBeVisible();
        await expect(page.getByTestId('factory-code')).toBeFocused();

        await page.getByTestId('factory-code').fill('naranja-42');
        await page.getByTestId('factory-code-submit').click();
        await expect(form).toBeHidden();
        await expect(page.getByTestId('metric-yield')).toHaveText('100 %');
        expect(codes).toContain('naranja-42');

        await page.reload();
        await expect(page.getByTestId('metric-yield')).toHaveText('100 %');
        await expect(form).toBeHidden();
    });

    test('says when the stored code is wrong', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('bkt-workshop-feedback', JSON.stringify({ author: 'Lucía', code: 'viejo' })));
        await page.route('**/api/factory**', (route) => route.fulfill({ status: 401, json: { error: 'El código del workshop no es correcto.', needsCode: true } }));
        await page.goto('/factory-insights');
        await expect(page.getByTestId('factory-code-error')).toHaveText('El código del workshop no es correcto.');
    });

    test('says so when the factory trace is not configured', async ({ page }) => {
        await page.route('**/api/factory**', (route) => route.fulfill({ status: 503, json: { error: 'La traza de la software factory no está configurada.' } }));
        await page.goto('/factory-insights');
        await expect(page.getByTestId('factory-status')).toHaveText('La traza de la software factory no está configurada.');
    });

    for (const theme of ['dark', 'light'] as const) {
        test(`has no WCAG A/AA violations with a trace open (${theme} theme)`, async ({ page }) => {
            await mockFactory(page);
            await page.addInitScript((value: string) => localStorage.setItem('theme', value), theme);
            await page.goto('/factory-insights#47');
            await page.getByTestId('trace-run-101').getByText('Jobs y logs (1)').click();
            await page.getByTestId('job-log-9001').click();
            await expect(page.getByTestId('job-log-output-9001')).toContainText('Done');
            const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
            expect(results.violations).toEqual([]);
        });
    }
});
