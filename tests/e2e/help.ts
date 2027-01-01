import { test as base, expect, type Page } from '@playwright/test';
/** Every test fails when the page logs an error. Map pieces that the network refuses are not the site's fault. */
export const test = base.extend<{ errors: string[] }>({ errors: [async ({ page }, use) => { const e: string[] = []; page.on('pageerror', (x) => e.push(x.message)); page.on('console', (m) => { if (m.type() === 'error' && !/openfreemap|ERR_(NETWORK|INTERNET|CONNECTION|NAME)|requestFullscreen/i.test(`${m.text()} ${m.location().url}`)) e.push(m.text()); }); await use(e); expect(e).toEqual([]); }, { auto: true }] });
export const ready = (page: Page) => expect(page.locator('.stage[data-gl="ready"]')).toBeVisible({ timeout: 30_000 });
export { expect };
