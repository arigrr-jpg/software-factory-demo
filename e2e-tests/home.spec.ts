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

    test('shows the savings goal of a tagged savings transfer', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('accounts-grid').getByRole('link', { name: /Cuenta Ahorro/ }).click();
        const transfer = page
            .getByTestId('transactions-table')
            .getByRole('row')
            .filter({ hasText: 'Traspaso desde nómina' })
            .first();
        await expect(transfer.getByTestId('transaction-savings-goal')).toHaveText(/Viaje a Japón/);
        await expect(transfer).toContainText('Ahorro');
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
