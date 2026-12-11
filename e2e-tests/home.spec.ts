import { test, expect } from '@playwright/test';

test.describe('Home page', () => {
    test('shows the global position with accounts and total balance', async ({ page }) => {
        await page.goto('/');
        await expect(page.getByRole('heading', { level: 1, name: 'Posición global' })).toBeVisible();
        await expect(page.getByTestId('total-balance')).toBeVisible();
        await expect(page.getByTestId('accounts-grid').getByRole('link')).toHaveCount(3);
    });

    test('navigates to an account and lists its transactions', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('accounts-grid').getByRole('link').first().click();
        await expect(page.getByTestId('account-details')).toBeVisible();
        await expect(page.getByTestId('transactions-table')).toBeVisible();
    });

    test('balance chart summarises the period and walks the days with the keyboard', async ({ page }) => {
        await page.goto('/');
        await expect(page.getByTestId('balance-chart')).toBeVisible();
        await expect(page.getByTestId('balance-chart-summary')).toContainText('Saldo diario del 1 oct al 30 nov');
        const plot = page.getByRole('group', { name: /Gráfica del saldo diario/ });
        await plot.focus();
        const tooltip = page.getByTestId('balance-chart-tooltip');
        await expect(tooltip).toContainText('30 nov');
        await plot.press('Home');
        await expect(tooltip).toContainText('1 oct');
    });

    test('account page shows a monthly summary, newest month first', async ({ page }) => {
        await page.goto('/accounts/1');
        const summary = page.getByTestId('monthly-summary');
        await expect(summary.getByRole('heading', { level: 2, name: 'Resumen mensual' })).toBeVisible();
        await expect(summary.getByRole('row').filter({ has: page.getByRole('rowheader') })).toHaveText([/Noviembre 2026/, /Octubre 2026/]);
        const november = page.getByTestId('monthly-summary-2026-11');
        await expect(november).toContainText('823,56');
        await expect(november).toContainText('+11 %');
        await expect(page.getByTestId('monthly-summary-2026-10')).toContainText('—');
    });

    test('navigates to the cards page', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('nav-cards').click();
        await expect(page.getByTestId('cards-grid')).toBeVisible();
    });
});

test.describe('Theme toggle', () => {
    test('switches between dark and light and persists the choice', async ({ page }) => {
        await page.addInitScript(() => {
            if (!localStorage.getItem('theme')) localStorage.setItem('theme', 'dark');
        });
        await page.goto('/');
        const html = page.locator('html');
        await expect(html).toHaveClass(/dark/);

        await page.getByTestId('theme-toggle').click();
        await expect(html).not.toHaveClass(/dark/);
        expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('light');

        await page.reload();
        await expect(html).not.toHaveClass(/dark/);
    });
});
