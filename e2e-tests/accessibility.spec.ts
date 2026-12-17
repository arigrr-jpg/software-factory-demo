import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const pages = [
    { name: 'home', path: '/', ready: 'accounts-grid' },
    { name: 'account details', path: '/accounts/1', ready: 'account-details' },
    { name: 'cards', path: '/cards', ready: 'cards-grid' },
    { name: 'investments', path: '/investments', ready: 'holdings-table' },
    { name: 'holding details', path: '/investments/ACC', ready: 'holding-detail' },
    { name: 'about', path: '/about', ready: 'about-section' },
    { name: 'monthly summary', path: '/resumen/2026-11', ready: 'monthly-summary' },
];

const themes = ['dark', 'light'] as const;

test.describe('Accessibility', () => {
    for (const theme of themes) {
    for (const { name, path, ready } of pages) {
        test(`${name} page has no WCAG A/AA violations (${theme} theme)`, async ({ page }) => {
            await page.addInitScript((value: string) => localStorage.setItem('theme', value), theme);
            await page.goto(path);
            await page.getByTestId(ready).waitFor();

            const results = await new AxeBuilder({ page })
                .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
                .analyze();

            expect(results.violations).toEqual([]);
        });
    }
    }
});
