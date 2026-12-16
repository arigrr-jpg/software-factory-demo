import { test, expect } from '@playwright/test';

test.describe('Account page', () => {
    test('Copy IBAN - copies the IBAN without spaces and announces it', async ({ page, context }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.goto('/accounts/1');
        await expect(page.getByTestId('account-iban')).toHaveText('ES00 018 200 000 000 000 000 01');

        await page.getByRole('button', { name: 'Copiar IBAN' }).click();

        await expect(page.getByTestId('copy-iban-status')).toHaveText('Copiado');
        await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('ES0001820000000000000001');
        // The message clears itself after a couple of seconds.
        await expect(page.getByTestId('copy-iban-status')).toHaveText('');
    });

    test('Copy IBAN - announces a failure when the clipboard rejects the write', async ({ page }) => {
        await page.addInitScript(() => {
            Object.defineProperty(navigator, 'clipboard', {
                value: { writeText: () => Promise.reject(new Error('denied')) },
            });
        });
        await page.goto('/accounts/1');

        await page.getByRole('button', { name: 'Copiar IBAN' }).click();

        await expect(page.getByTestId('copy-iban-status')).toHaveText('No se pudo copiar');
    });

    test('Search - filters the transactions by description, ignoring case', async ({ page }) => {
        await page.goto('/accounts/1');
        const rows = page.getByTestId('transactions-table').locator('tbody tr');
        const total = await rows.count();
        await expect(page.getByTestId('transaction-search-status')).toHaveText(`${total} movimientos`);

        await page.getByLabel('Buscar por concepto').fill('NÓMINA');

        await expect(rows.filter({ visible: true })).toHaveCount(2);
        await expect(rows.filter({ visible: true }).first()).toContainText('Nómina noviembre');
        await expect(page.getByTestId('transaction-search-status')).toHaveText(`2 de ${total} movimientos`);
        // Stats stay as built: only the table follows the search.
        await expect(page.getByTestId('account-stats')).toContainText(String(total));

        await page.getByLabel('Buscar por concepto').fill('');
        await expect(rows.filter({ visible: true })).toHaveCount(total);
    });

    test('Search - shows an empty state when nothing matches', async ({ page }) => {
        await page.goto('/accounts/1');

        await page.getByLabel('Buscar por concepto').fill('zzz no existe');

        await expect(page.getByTestId('transaction-search-empty')).toBeVisible();
        await expect(page.getByTestId('transactions-table')).toBeHidden();
        await expect(page.getByTestId('transaction-search-status')).toHaveText('Ningún movimiento coincide con la búsqueda');
    });
});
