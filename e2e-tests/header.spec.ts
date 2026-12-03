import { test, expect, type Locator, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// The site is dark-only: the header and its menu must look the same
// whatever the visitor's OS colour scheme is.
interface HeaderParts {
  header: Locator;
  menu: Locator;
  menuLink: Locator;
}

async function openMenu(page: Page): Promise<HeaderParts> {
  await page.goto('/');
  await page.getByRole('button', { name: /toggle menu/i }).click();
  const menu = page.getByRole('navigation', { name: 'Main' });
  await expect(menu).toBeVisible();
  return {
    header: page.getByRole('banner'),
    menu,
    menuLink: menu.getByRole('link', { name: 'Home' }),
  };
}

function cssOf(locator: Locator, property: string): Promise<string> {
  return locator.evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop), property);
}

test.describe('Header menu - dark theme', () => {
  test('Header menu - looks the same in OS light and dark mode', async ({ browser }) => {
    const lightContext = await browser.newContext({ colorScheme: 'light' });
    const darkContext = await browser.newContext({ colorScheme: 'dark' });
    try {
      const dark = await test.step('Read header and menu colours in OS dark mode', async () => {
        const parts = await openMenu(await darkContext.newPage());
        return {
          header: await cssOf(parts.header, 'background-color'),
          menu: await cssOf(parts.menu, 'background-color'),
          menuText: await cssOf(parts.menuLink, 'color'),
        };
      });

      await test.step('OS light mode shows the same dark colours', async () => {
        const light = await openMenu(await lightContext.newPage());
        await expect(light.header).toHaveCSS('background-color', dark.header);
        await expect(light.menu).toHaveCSS('background-color', dark.menu);
        await expect(light.menu).not.toHaveCSS('background-color', 'rgb(255, 255, 255)');
        await expect(light.menuLink).toHaveCSS('color', dark.menuText);
      });
    } finally {
      await lightContext.close();
      await darkContext.close();
    }
  });

  test.describe('OS light mode', () => {
    test.use({ colorScheme: 'light' });

    test('Header menu - open menu has no contrast violations in OS light mode', async ({ page }) => {
      await test.step('Open the menu', async () => {
        await openMenu(page);
      });

      await test.step('Scan the header for colour-contrast violations', async () => {
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2aa'])
          .include('header')
          .analyze();
        expect(results.violations.filter(v => v.id === 'color-contrast')).toEqual([]);
      });
    });
  });
});
