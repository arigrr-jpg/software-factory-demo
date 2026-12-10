import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { BOARD_PORT } from '../playwright.config';

test.use({ baseURL: `http://localhost:${BOARD_PORT}` });

test.describe('Ticket board (astro dev)', () => {
    test('is linked from the app footer and has a column per label', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('footer-board-link').click();
        await expect(page.getByRole('heading', { level: 1, name: 'Kanban board' })).toBeVisible();
        await expect(page.getByTestId('column-todo').getByTestId('ticket-BKT-101')).toBeVisible();
        await expect(page.getByTestId('column-backlog').getByTestId('ticket-BKT-102')).toBeVisible();
        await expect(page.getByTestId('column-in-review')).toBeVisible();
        await expect(page.getByTestId('theme-toggle')).toHaveCount(0);
    });

    test('opens a ticket in a dialog and copies its prompt for the agent', async ({ page, context }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.goto('/tablero');
        await page.getByTestId('ticket-BKT-103').click();
        const dialog = page.getByTestId('dialog-BKT-103');
        await expect(dialog.getByRole('heading', { name: 'Bug: IBAN mal agrupado' })).toBeVisible();
        await expect(dialog.getByTestId('prompt-BKT-103')).toHaveText('Usa el agente planner para planificar el ticket BKT-103');
        await dialog.getByTestId('copy-BKT-103').click();
        await expect(dialog.getByRole('status')).toHaveText('Copiado');
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Usa el agente planner para planificar el ticket BKT-103');
        await dialog.getByRole('button', { name: 'Cerrar' }).click();
        await expect(dialog).toBeHidden();
    });

    for (const theme of ['dark', 'light'] as const) {
        test(`has no WCAG A/AA violations, dialog open (${theme} theme)`, async ({ page }) => {
            await page.addInitScript((value: string) => localStorage.setItem('theme', value), theme);
            await page.goto('/tablero');
            await page.getByTestId('ticket-BKT-103').click();
            await expect(page.getByTestId('dialog-BKT-103')).toBeVisible();
            const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
            expect(results.violations).toEqual([]);
        });
    }
});
