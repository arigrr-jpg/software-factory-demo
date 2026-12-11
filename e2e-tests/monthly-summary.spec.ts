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
            const previous = page.getByRole('link', { name: 'Mes anterior: octubre de 2026' });
            await expect(previous).toHaveText('octubre de 2026');
            await expect(previous).toHaveAttribute('href', '/resumen/2026-10');
            await expect(page.getByTestId('next-month-link')).toHaveCount(0);
        });
    });

    test('shows October 2026 without a previous month and walks to November', async ({ page }) => {
        await page.goto('/resumen/2026-10');

        await test.step('shows the month with its figures', async () => {
            await expect(page.getByRole('heading', { level: 1, name: 'octubre de 2026' })).toBeVisible();
            await expect(page.getByTestId('monthly-income')).toHaveText('2.581,12 €');
            await expect(page.getByTestId('monthly-expense')).toHaveText('1.457,07 €');
            await expect(page.getByTestId('monthly-net')).toHaveText('1.124,05 €');
        });

        await test.step('says there is no previous month', async () => {
            await expect(page.getByTestId('no-previous-month')).toHaveText('No hay mes anterior con el que comparar.');
            await expect(page.getByTestId('previous-month-link')).toHaveCount(0);
        });

        await test.step('follows the link to November', async () => {
            await page.getByRole('link', { name: 'Mes siguiente: noviembre de 2026' }).click();
            await expect(page).toHaveURL(/\/resumen\/2026-11$/);
        });
    });

    test('the main nav links to the latest month and stays active on every month', async ({ page }) => {
        await page.goto('/');
        const link = page.getByTestId('nav-monthly-summary');

        await test.step('points to November 2026 and is not active on the home page', async () => {
            await expect(link).toHaveText('Resumen mensual');
            await expect(link).toHaveAttribute('href', '/resumen/2026-11');
            await expect(link).not.toHaveAttribute('aria-current', 'page');
        });

        await test.step('lands on November 2026 and marks the link active', async () => {
            await link.click();
            await expect(page).toHaveURL(/\/resumen\/2026-11$/);
            await expect(page.getByTestId('nav-monthly-summary')).toHaveAttribute('aria-current', 'page');
        });

        await test.step('stays active on October 2026', async () => {
            await page.goto('/resumen/2026-10');
            await expect(page.getByTestId('nav-monthly-summary')).toHaveAttribute('aria-current', 'page');
            await expect(page.getByTestId('nav-home')).not.toHaveAttribute('aria-current', 'page');
        });
    });

    test('an unknown month shows the BKT Bank 404', async ({ page }) => {
        await test.step('answers 404 with the branded page', async () => {
            const response = await page.goto('/resumen/2026-13');
            expect(response?.status()).toBe(404);
            await expect(page.getByTestId('not-found')).toBeVisible();
        });
    });
});
