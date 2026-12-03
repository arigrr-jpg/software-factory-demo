import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// The site is dark-only: the header and its menu must look the same
// whatever the visitor's OS colour scheme is.
async function openMenuAndReadColors(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /toggle menu/i }).click();
  const menu = page.getByRole('navigation', { name: 'Main' });
  await expect(menu).toBeVisible();
  const header = page.getByRole('banner');
  return {
    header: await header.evaluate(el => getComputedStyle(el).backgroundColor),
    menu: await menu.evaluate(el => getComputedStyle(el).backgroundColor),
    menuText: await menu.getByRole('link', { name: 'Home' }).evaluate(el => getComputedStyle(el).color),
  };
}

test.describe('Header menu - dark theme', () => {
  test('Header menu - looks the same in OS light and dark mode', async ({ browser }) => {
    const lightContext = await browser.newContext({ colorScheme: 'light' });
    const darkContext = await browser.newContext({ colorScheme: 'dark' });
    try {
      const light = await openMenuAndReadColors(await lightContext.newPage());
      const dark = await openMenuAndReadColors(await darkContext.newPage());
      expect(light).toEqual(dark);
      expect(light.menu).not.toBe('rgb(255, 255, 255)');
    } finally {
      await lightContext.close();
      await darkContext.close();
    }
  });

  test('Header menu - open menu has no contrast violations in OS light mode', async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: 'light' });
    try {
      const page = await context.newPage();
      await openMenuAndReadColors(page);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2aa'])
        .include('header')
        .analyze();
      expect(results.violations.filter(v => v.id === 'color-contrast')).toEqual([]);
    } finally {
      await context.close();
    }
  });
});
