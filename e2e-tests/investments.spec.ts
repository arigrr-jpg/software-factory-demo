import { test, expect } from '@playwright/test';

test.describe('Investments page', () => {
    test('Investments - opens from the nav and shows the portfolio', async ({ page }) => {
        await test.step('Navigate from the home page', async () => {
            await page.goto('/');
            await page.getByTestId('nav-investments').click();
            await expect(page).toHaveURL(/\/investments\/?$/);
        });

        await test.step('Show the summary and one row per holding', async () => {
            await expect(page.getByRole('heading', { level: 1, name: 'Inversiones' })).toBeVisible();
            await expect(page.getByTestId('nav-investments')).toHaveAttribute('aria-current', 'page');
            await expect(page.getByTestId('portfolio-value')).toHaveText('11.958,00 €');
            await expect(page.getByTestId('portfolio-cost')).toHaveText('10.665,50 €');
            await expect(page.getByTestId('portfolio-gain')).toContainText('+1.292,50 €');
            await expect(page.getByTestId('holdings-table').getByRole('row')).toHaveCount(6);
            await expect(page.getByTestId('holding-ACC')).toContainText('-170,00 €');
        });
    });
});
