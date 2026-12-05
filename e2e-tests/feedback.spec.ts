import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function openDialog(page: Page): Promise<void> {
    await page.goto('/cards');
    await page.getByTestId('nav-feedback').click();
    await expect(page.getByTestId('feedback-dialog')).toBeVisible();
}

async function fill(page: Page): Promise<void> {
    await page.getByTestId('feedback-author').fill('Lucía Pérez');
    await page.getByTestId('feedback-code').fill('naranja-42');
    await page.getByTestId('feedback-title').fill('Exportar movimientos');
    await page.getByTestId('feedback-description').fill('Un botón para descargar CSV.');
}

test.describe('Workshop feedback', () => {
    test('sends a proposal and shows the new issue', async ({ page }) => {
        let sent: Record<string, unknown> = {};
        await page.route('**/api/feedback', async (route) => {
            sent = route.request().postDataJSON();
            await route.fulfill({ status: 201, json: { issueUrl: 'https://github.com/acme/toys/issues/42', issueNumber: 42 } });
        });

        await openDialog(page);
        await fill(page);
        await expect(page.getByRole('complementary', { name: 'Vista previa del issue' })).toContainText('Exportar movimientos');
        await page.getByTestId('feedback-submit').click();

        await expect(page.getByTestId('feedback-done')).toBeVisible();
        await expect(page.getByTestId('feedback-link')).toHaveText('#42');
        await expect(page.getByTestId('feedback-link')).toHaveAttribute('href', 'https://github.com/acme/toys/issues/42');
        expect(sent).toMatchObject({ author: 'Lucía Pérez', code: 'naranja-42', title: 'Exportar movimientos', page: '/cards' });
    });

    test('shows the error and clears a wrong code', async ({ page }) => {
        await page.route('**/api/feedback', (route) =>
            route.fulfill({ status: 401, json: { error: 'El código del workshop no es correcto.' } }),
        );

        await openDialog(page);
        await fill(page);
        await page.getByTestId('feedback-submit').click();

        await expect(page.getByTestId('feedback-error')).toHaveText('El código del workshop no es correcto.');
        await expect(page.getByTestId('feedback-code')).toHaveValue('');
        await expect(page.getByTestId('feedback-code')).toBeFocused();
    });

    for (const theme of ['dark', 'light'] as const) {
        test(`open dialog has no WCAG A/AA violations (${theme} theme)`, async ({ page }) => {
            await page.addInitScript((value: string) => localStorage.setItem('theme', value), theme);
            // Without motion the dialog is fully opaque at once, so axe never sees mid-fade colours.
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await openDialog(page);
            await fill(page);
            const results = await new AxeBuilder({ page })
                .include('[data-testid="feedback-dialog"]')
                .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
                .analyze();
            const summary = results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.failureSummary) }));
            expect(summary).toEqual([]);
        });
    }
});
