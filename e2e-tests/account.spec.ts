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
        const search = page.getByLabel('Buscar por concepto');
        const status = page.getByTestId('transaction-search-status');
        const rows = page.getByTestId('transactions-table').locator('tbody tr');
        const total = await rows.count();

        await test.step('shows every transaction before searching', async () => {
            await expect(status).toHaveText(`${total} movimientos`);
        });

        await test.step('keeps only the matching rows', async () => {
            await search.fill('NÓMINA');

            await expect(rows.filter({ visible: true })).toHaveCount(2);
            await expect(rows.filter({ visible: true }).first()).toContainText('Nómina noviembre');
            await expect(status).toHaveText(`2 de ${total} movimientos`);
            // Stats stay as built: only the table follows the search.
            await expect(page.getByTestId('account-stats-count')).toHaveText(String(total));
        });

        await test.step('shows every row again when the search is cleared', async () => {
            await search.fill('');

            await expect(rows.filter({ visible: true })).toHaveCount(total);
            await expect(status).toHaveText(`${total} movimientos`);
        });
    });

    test('Search - shows an empty state when nothing matches', async ({ page }) => {
        await page.goto('/accounts/1');

        await page.getByLabel('Buscar por concepto').fill('zzz no existe');

        await expect(page.getByTestId('transaction-search-empty')).toHaveText('Ningún movimiento coincide con la búsqueda.');
        await expect(page.getByTestId('transactions-table')).toBeHidden();
        await expect(page.getByTestId('transaction-search-status')).toHaveText('Ningún movimiento coincide con la búsqueda');
    });
});
