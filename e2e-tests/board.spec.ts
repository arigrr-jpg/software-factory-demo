import { test, expect } from '@playwright/test';
import { encodeBoardState } from '../src/lib/ticket-state';

const importLink = `/tablero#estado=${encodeBoardState([
    { id: 'BKT-102', etiqueta: 'agent:implement', cerrado: false, exploracion: 'easy-call: el fallo está en formatIban.' },
    { id: 'BKT-105', etiqueta: 'agent:implement', cerrado: true, duplicado_de: 'BKT-102' },
    { id: 'BKT-106', etiqueta: 'needs-a-human', cerrado: false },
])}`;

test.describe('Ticket board', () => {
    test('is linked from the footer, without the app menu', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('footer-board-link').click();
        await expect(page.getByRole('heading', { level: 1, name: 'Tablero' })).toBeVisible();
        await expect(page.getByTestId('ticket-BKT-101')).toBeVisible();
        await expect(page.getByTestId('column-en-revision')).toBeVisible();
        await expect(page.getByTestId('theme-toggle')).toHaveCount(0);
        await expect(page.getByTestId('board-forget')).toBeHidden();
    });

    test('takes the state from a local board link and keeps it in the browser', async ({ page }) => {
        await page.goto(importLink);
        await expect(page.getByTestId('column-listo').getByTestId('ticket-BKT-102')).toBeVisible();
        await expect(page.getByTestId('column-hecho').getByTestId('ticket-BKT-105')).toContainText('Duplicado de BKT-102');
        await expect(page.getByTestId('column-necesita-persona').getByTestId('ticket-BKT-106')).toBeVisible();
        await expect(page).toHaveURL(/\/tablero$/);

        await page.reload();
        await expect(page.getByTestId('column-listo').getByTestId('ticket-BKT-102')).toContainText('agent:implement');
        await page.getByTestId('ticket-BKT-102').getByText('Exploración').click();
        await expect(page.getByTestId('ticket-BKT-102')).toContainText('el fallo está en formatIban');

        await page.getByTestId('board-forget').click();
        await expect(page.getByTestId('board-forget')).toBeHidden();
        await expect(page.getByTestId('ticket-BKT-102')).not.toContainText('el fallo está en formatIban');
    });

    test('copies a ticket for the agent', async ({ page, context }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.goto('/tablero');
        await page.getByTestId('copy-BKT-102').click();
        await expect(page.getByTestId('ticket-BKT-102').getByRole('status')).toHaveText('Copiado');
        const copied = await page.evaluate(() => navigator.clipboard.readText());
        expect(copied).toMatch(/^Ticket BKT-102\n\n# Bug: IBAN mal agrupado\n/);
    });
});
