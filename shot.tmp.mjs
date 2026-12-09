import { chromium } from '@playwright/test';
const [out, dark] = process.argv.slice(2);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
if (dark) await p.addInitScript(() => localStorage.setItem('theme', 'dark'));
await p.goto('http://localhost:4399/accounts/2');
await p.getByTestId('savings-goals').scrollIntoViewIfNeeded();
await p.getByTestId('savings-goals').screenshot({ path: out });
await b.close();
