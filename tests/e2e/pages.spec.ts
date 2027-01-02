import AxeBuilder from '@axe-core/playwright';
import { expect, ready, test } from './help';
const PAGES = ['/', '/?mode=replay', '/matches', '/stadiums', '/world-cups', '/derbies', '/extremes', '/play', '/my-club', '/visited', '/how-it-works', '/about', '/stadium/estadio-azteca', '/stadium/stade-de-labbe-deschamps', '/stadium/ao-shirley-recreation-ground'];
for (const url of PAGES) test(`${url} is complete, fits the screen and passes axe`, async ({ page }) => {
  await page.goto(url); await expect(page.locator('h1').first()).not.toBeEmpty(); if (url.startsWith('/?') || url === '/') await ready(page); await page.waitForTimeout(700);
  expect(await page.title()).toMatch(/Floodlit/); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); expect(await page.evaluate(() => document.body.innerText)).not.toMatch(/lorem|coming soon|undefined|\bNaN\b|\[object/i);
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze(); expect(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
});
test('no dead links inside the site', async ({ page, request, isMobile }) => {
  test.skip(isMobile, 'once is enough'); const seen = new Set<string>(); for (const u of PAGES.filter((p) => p !== '/stadiums')) { await page.goto(u); await page.waitForTimeout(300); for (const h of await page.locator('a[href^="/"]').evaluateAll((a) => a.map((x) => x.getAttribute('href')!))) seen.add(h.split('#')[0]!); }
  await page.goto('/stadiums'); for (const h of (await page.locator('.grounds a, .countries a').evaluateAll((a) => a.map((x) => x.getAttribute('href')!))).filter((_, i) => i < 40 || i % 60 === 0)) seen.add(h);
  const bad: string[] = [], all = [...seen].filter(Boolean); for (let i = 0; i < all.length; i += 8) await Promise.all(all.slice(i, i + 8).map(async (h) => { const r = await request.get(h); if (!r.ok()) bad.push(`${h} ${r.status()}`); })); expect(bad).toEqual([]); expect(all.length).toBeGreaterThan(50);
});
test('a stadium page shows who plays there', async ({ page }) => {
  await page.goto('/stadium/san-siro'); const list = page.locator('.ground-head .emblems li'); await expect(list).toHaveCount(3); await expect(list.nth(0)).toContainText('AC Milan'); await expect(list.nth(2).locator('img')).toHaveJSProperty('complete', true); expect(await list.nth(2).locator('img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  await page.goto('/stadium/wembley-stadium'); await expect(list).toHaveText(['England national team']);
});
