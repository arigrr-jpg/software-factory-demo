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
});
