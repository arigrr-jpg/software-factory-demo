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

    test('navigates to the cards page', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('nav-cards').click();
        await expect(page.getByTestId('cards-grid')).toBeVisible();
    });
});

test.describe('Savings goals', () => {
    test('Cuenta Ahorro shows its savings goals with progress and pace', async ({ page }) => {
        await page.goto('/accounts/2');
        const section = page.getByTestId('savings-goals');
        await expect(section.getByRole('heading', { level: 2, name: 'Mis huchas' })).toBeVisible();
        await expect(section.getByRole('article')).toHaveCount(3);
        await expect(section.getByRole('progressbar', { name: 'Progreso de Viaje a Japón' })).toHaveAttribute(
            'aria-valuetext',
            /^1\.200\s€ de 3\.000\s€$/,
        );
        await expect(section).toContainText('1.200 € de 3.000 €');
        await expect(section.getByTestId('savings-goal-pace')).toHaveText([
            'Vas por delante · 52,49 €',
            'Vas por detrás · 185,79 €',
        ]);
        await expect(section).toContainText('¡Conseguida!');
    });

    test('Cuenta Ahorro shows its unassigned balance and how savings are split', async ({ page }) => {
        await page.goto('/accounts/2');
        const section = page.getByTestId('savings-goals');
        await expect(section.getByTestId('savings-goals-unassigned')).toHaveText(/^Sin asignar\s*1\.412,50\s€$/);
        await expect(section.getByTestId('savings-goals-split').getByRole('listitem')).toHaveText([
            /^Bicicleta nueva\s*500\s€$/,
            /^Viaje a Japón\s*1\.200\s€$/,
            /^Fondo de emergencia\s*6\.000\s€$/,
            /^Sin asignar\s*1\.412,50\s€$/,
        ]);
        await expect(section.getByTestId('savings-goals-over-allocated')).toHaveCount(0);
    });

    test('Cuenta Nómina has no savings goals section', async ({ page }) => {
        await page.goto('/accounts/1');
        await expect(page.getByTestId('account-details')).toBeVisible();
        await expect(page.getByTestId('savings-goals')).toHaveCount(0);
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
