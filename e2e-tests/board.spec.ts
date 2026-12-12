import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Ticket board', () => {
    test('is linked from the app footer and has a column per label', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('footer-board-link').click();
        await expect(page.getByRole('heading', { level: 1, name: 'Kanban board' })).toBeVisible();
        await expect(page.getByTestId('column-todo').getByTestId('ticket-BKT-101')).toBeVisible();
        await expect(page.getByTestId('column-backlog').getByTestId('ticket-BKT-103')).toBeVisible();
        await expect(page.getByTestId('column-in-review')).toBeVisible();
        await expect(page.getByTestId('theme-toggle')).toHaveCount(0);
    });

    test('opens a ticket in a dialog and copies its prompt for the agent', async ({ page, context }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.goto('/tablero');
        await page.getByTestId('ticket-BKT-101').click();
        const dialog = page.getByTestId('dialog-BKT-101');
        await expect(dialog.getByTestId('prompt-BKT-101')).toHaveText('Usa el agente triager para hacer el triaje del Backlog');
        await dialog.getByTestId('copy-BKT-101').click();
        await expect(dialog.getByRole('status')).toHaveText('Copiado');
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Usa el agente triager para hacer el triaje del Backlog');
        await dialog.getByRole('button', { name: 'Cerrar' }).click();
        await expect(dialog).toBeHidden();
    });

    test('shows no prompt for a Backlog ticket, which waits for the triage', async ({ page }) => {
        await page.goto('/tablero');
        await page.getByTestId('ticket-BKT-102').click();
        const dialog = page.getByTestId('dialog-BKT-102');
        await expect(dialog.getByRole('heading', { name: 'El IBAN se muestra en bloques de tres caracteres' })).toBeVisible();
        await expect(dialog.getByTestId('prompt-BKT-102')).toHaveCount(0);
        await expect(dialog.getByTestId('copy-BKT-102')).toHaveCount(0);
    });

    for (const theme of ['dark', 'light'] as const) {
        test(`has no WCAG A/AA violations, dialog open (${theme} theme)`, async ({ page }) => {
            await page.addInitScript((value: string) => localStorage.setItem('theme', value), theme);
            await page.goto('/tablero');
            await page.getByTestId('ticket-BKT-102').click();
            await expect(page.getByTestId('dialog-BKT-102')).toBeVisible();
            const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
            expect(results.violations).toEqual([]);
        });
    }
});
