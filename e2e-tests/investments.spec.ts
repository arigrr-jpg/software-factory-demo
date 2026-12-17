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

    test('Investments - the weight chart shows each holding by market value', async ({ page }) => {
        await page.goto('/investments');
        const chart = page.getByTestId('portfolio-weights');

        await test.step('Show one bar per holding, largest first, with its weight and value', async () => {
            await expect(chart.getByRole('heading', { level: 2, name: 'Distribución de la cartera' })).toBeVisible();
            const bars = chart.getByRole('link');
            await expect(bars).toHaveCount(5);
            const expected = [
                ['BKTG', '28,7 %', '3.426,00 €'],
                ['EUSO', '22,0 %', '2.628,00 €'],
                ['BML', '20,5 %', '2.452,00 €'],
                ['FVN', '16,9 %', '2.022,00 €'],
                ['ACC', '12,0 %', '1.430,00 €'],
            ];
            for (const [index, [symbol, weight, value]] of expected.entries()) {
                const bar = bars.nth(index);
                await expect(bar).toHaveAttribute('data-testid', `portfolio-weight-${symbol}`);
                await expect(bar).toContainText(weight);
                await expect(bar).toContainText(value);
            }
        });

        await test.step('Name each bar from its visible text', async () => {
            await expect(page.getByTestId('portfolio-weight-ACC')).toHaveAccessibleName('Ver detalle de Aceros del Cantábrico ACC 12,0 % 1.430,00 €');
        });
    });

    test('Investments - a click on a bar opens the holding detail', async ({ page }) => {
        await page.goto('/investments');
        await page.getByTestId('portfolio-weight-ACC').click();

        await expect(page).toHaveURL(/\/investments\/ACC\/?$/);
        await expect(page).toHaveTitle('BKT Bank - Aceros del Cantábrico');
        await expect(page.getByRole('heading', { level: 1, name: 'Aceros del Cantábrico' })).toBeVisible();
        await expect(page.getByTestId('holding-detail-units')).toHaveText('250');
        await expect(page.getByTestId('holding-detail-average-cost')).toHaveText('6,40 €');
        await expect(page.getByTestId('holding-detail-price')).toHaveText('5,72 €');
        await expect(page.getByTestId('holding-detail-value')).toHaveText('1.430,00 €');
        await expect(page.getByTestId('holding-detail-cost')).toHaveText('1.600,00 €');
        await expect(page.getByTestId('holding-detail-gain')).toHaveText(/^-170,00\s€\s*\(-10,6\s%\)$/); // ml-1 spaces them, as in the summary
        await expect(page.getByTestId('holding-detail-weight')).toHaveText('12,0 %');
        await expect(page.getByTestId('nav-investments')).toHaveAttribute('aria-current', 'page');
    });

    test('Investments - Enter on a focused bar opens the holding detail', async ({ page }) => {
        await page.goto('/investments');
        const bar = page.getByTestId('portfolio-weight-BKTG');
        await bar.focus();
        await expect(bar).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page).toHaveURL(/\/investments\/BKTG\/?$/);
    });

    test('Investments - the holding name in the table opens its detail', async ({ page }) => {
        await page.goto('/investments');
        await page.getByTestId('holding-link-FVN').click();
        await expect(page).toHaveURL(/\/investments\/FVN\/?$/);
        await expect(page.getByRole('heading', { level: 1, name: 'Ferrovía Norte' })).toBeVisible();
    });

    test('Investments - the back link returns to the portfolio', async ({ page }) => {
        await page.goto('/investments/ACC');
        await page.getByTestId('holding-detail-back').click();
        await expect(page).toHaveURL(/\/investments\/?$/);
        await expect(page.getByTestId('portfolio-weights')).toBeVisible();
    });

    test('Investments - an unknown holding shows the BKT Bank 404', async ({ page }) => {
        const response = await page.goto('/investments/XYZ');
        expect(response?.status()).toBe(404);
        await expect(page.getByTestId('not-found')).toBeVisible();
    });
});
