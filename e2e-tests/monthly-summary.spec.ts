import { test, expect } from '@playwright/test';

test.describe('Monthly summary', () => {
    test('shows November 2026 with its figures, top Categories and a link to October', async ({ page }) => {
        await page.goto('/resumen/2026-11');

        await test.step('names the month in the heading', async () => {
            await expect(page.getByRole('heading', { level: 1, name: 'noviembre de 2026' })).toBeVisible();
        });

        await test.step('shows income, spending and net saving', async () => {
            await expect(page.getByTestId('monthly-income')).toHaveText('2.581,38 €');
            await expect(page.getByTestId('monthly-expense')).toHaveText('1.716,29 €');
            await expect(page.getByTestId('monthly-net')).toHaveText('865,09 €');
            await expect(page.getByTestId('monthly-net-label')).toHaveText('Ahorro');
        });

        await test.step('lists the three Categories with the most spending, biggest first', async () => {
            const categories = page.getByTestId('top-categories').getByRole('listitem');
            await expect(categories.getByTestId('top-category-name')).toHaveText(['Vivienda', 'Compras', 'Restaurantes']);
            await expect(categories.getByTestId('top-category-amount')).toHaveText(['945,00 €', '219,94 €', '193,30 €']);
        });

        await test.step('compares income and spending with October', async () => {
            await expect(page.getByTestId('income-change-amount')).toHaveText('+0,26 €');
            await expect(page.getByTestId('expense-change-amount')).toHaveText('+259,22 €');
            await expect(page.getByTestId('expense-change-percent')).toHaveText('(+17,8 %)');
        });

        await test.step('links to October and not to a next month', async () => {
            const previous = page.getByTestId('previous-month-link');
            await expect(previous).toHaveText('octubre de 2026');
            await expect(previous).toHaveAttribute('href', '/resumen/2026-10');
            await expect(page.getByTestId('next-month-link')).toHaveCount(0);
        });
    });

    test('shows October 2026 without a previous month and walks to November', async ({ page }) => {
        await page.goto('/resumen/2026-10');
        await expect(page.getByRole('heading', { level: 1, name: 'octubre de 2026' })).toBeVisible();
        await expect(page.getByTestId('monthly-income')).toHaveText('2.581,12 €');
        await expect(page.getByTestId('monthly-expense')).toHaveText('1.457,07 €');
        await expect(page.getByTestId('monthly-net')).toHaveText('1.124,05 €');
        await expect(page.getByTestId('no-previous-month')).toHaveText('No hay mes anterior con el que comparar.');
        await expect(page.getByTestId('previous-month-link')).toHaveCount(0);

        await page.getByTestId('next-month-link').click();
        await expect(page).toHaveURL(/\/resumen\/2026-11$/);
    });

    test('an unknown month shows the BKT Bank 404', async ({ page }) => {
        const response = await page.goto('/resumen/2026-13');
        expect(response?.status()).toBe(404);
        await expect(page.getByTestId('not-found')).toBeVisible();
    });
});
