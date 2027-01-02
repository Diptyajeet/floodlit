import { expect, test } from './help';
test('My club is remembered and gives a calendar', async ({ page, request }) => {
  await page.goto('/my-club'); await page.getByLabel('Your club').selectOption('arsenal'); await expect(page.locator('.next-one')).toContainText('Arsenal'); await page.reload(); await expect(page.getByLabel('Your club')).toHaveValue('arsenal');
  const r = await request.get('/api/club/arsenal/calendar'); expect(r.headers()['content-type']).toContain('text/calendar'); expect(await r.text()).toMatch(/^BEGIN:VCALENDAR\r\n[\s\S]*Arsenal[\s\S]*END:VCALENDAR\r\n$/);
  await page.getByRole('button', { name: 'Forget my club' }).click(); await page.reload(); await expect(page.getByLabel('Your club')).toHaveValue('');
});
test('the globe opens on the next match of My club', async ({ page }) => { await page.addInitScript(() => localStorage.setItem('floodlit.club', '"arsenal"')); await page.goto('/'); await expect(page.getByRole('dialog')).toContainText('Arsenal', { timeout: 30_000 }); });
test('visited grounds are kept, removed and read back from a file', async ({ page }) => {
  await page.goto('/stadium/anfield'); await page.getByRole('button', { name: 'I have been here' }).click(); await page.goto('/visited'); await expect(page.getByRole('heading', { name: '1 ground in 1 country' })).toBeVisible(); await page.getByRole('button', { name: 'Remove Anfield' }).click(); await expect(page.locator('.empty')).toBeVisible();
  const give = (t: string) => page.locator('input[type=file]').setInputFiles({ name: 'log.json', mimeType: 'application/json', buffer: Buffer.from(t) }); await give('{"x":1}'); await expect(page.getByText('Nothing was changed')).toBeVisible(); await give('{"anfield":{"n":"Anfield","c":"Liverpool","k":"England","at":[53.43,-2.96],"d":"2026-05-01"}}'); await expect(page.getByRole('heading', { name: '1 ground in 1 country' })).toBeVisible();
});
test('guess the ground: six tries, clues, and the same ground after a reload', async ({ page }) => {
  await page.goto('/play'); const box = page.getByRole('combobox'); let n = 0; await expect(box).toBeVisible();
  for (const g of ['anfield', 'salt lake', 'mineirao', 'san siro', 'eden park', 'fatorda', 'azteca']) { if (!(await box.isVisible())) break; await box.fill(g); await expect(page.getByRole('option').first()).toBeVisible(); await box.press('Enter'); await expect(page.locator('.guesses li')).toHaveCount(++n); if (n === 2) { await page.reload(); await expect(page.locator('.guesses li')).toHaveCount(2); } if (await page.locator('.answer').isVisible()) break; }
  await expect(page.locator('.answer a')).toHaveAttribute('href', /^\/stadium\//); expect(n).toBeLessThanOrEqual(6);
});
test('the time machine moves between tournaments', async ({ page }) => { await page.goto('/world-cups#1950'); await expect(page.getByRole('heading', { name: 'Brazil 1950' })).toBeVisible(); await page.getByRole('button', { name: '1966' }).click(); await expect(page.locator('.cup-final')).toContainText('4–2'); await page.keyboard.press('ArrowRight'); await expect(page.getByRole('heading', { name: 'Mexico 1970' })).toBeVisible(); });
test('no key is lost right after a click on a slow computer', async ({ page, browserName }, info) => {
  test.skip(browserName !== 'chromium' || info.project.name === 'phone', 'only Chromium can be slowed down'); test.setTimeout(90_000);
  const slow = await page.context().newCDPSession(page); await slow.send('Emulation.setCPUThrottlingRate', { rate: 5 });
  for (let n = 0; n < 5; n++) { await page.goto('/about'); await page.goto('/world-cups#1950'); await expect(page.getByRole('heading', { name: 'Brazil 1950' })).toBeVisible(); await page.getByRole('button', { name: '1966' }).click(); await expect(page.getByRole('heading', { name: 'England 1966' })).toBeVisible(); await page.keyboard.press('ArrowRight'); await expect(page.getByRole('heading', { name: 'Mexico 1970' })).toBeVisible({ timeout: 4000 }); }
});
test('step inside opens, moves and closes', async ({ page }) => { await page.goto('/stadium/camp-nou'); await page.getByRole('button', { name: 'Step inside' }).click(); const d = page.getByRole('dialog'); await expect(d).toContainText('Not a replica'); await expect(d.locator('canvas').or(d.getByText('cannot draw'))).toBeVisible(); const top = d.getByRole('button', { name: 'Top row' }); if (await top.isEnabled()) { await top.click(); await expect(top).toHaveAttribute('aria-pressed', 'true'); } await page.keyboard.press('Escape'); await expect(d).toBeHidden(); });
test('share cards are pictures', async ({ page, request }) => { await page.goto('/stadium/camp-nou'); await page.getByRole('button', { name: 'Share' }).click(); await expect(page.getByRole('img', { name: /Share card/ })).toBeVisible(); for (const u of ['/api/card/site/home', '/api/card/stadium/rams-park']) { const r = await request.get(u); expect(r.headers()['content-type']).toBe('image/png'); expect((await r.body()).length).toBeGreaterThan(8000); } expect((await request.get('/api/card/stadium/nope')).status()).toBe(404); expect((await request.get('/api/card/match/x?day=bad')).status()).toBe(404); });
test('the match list moves by day', async ({ page }) => { await page.goto('/matches?day=2027-02-06'); await expect(page.getByRole('heading', { name: 'Saturday, 6 February 2027' })).toBeVisible(); await expect(page.locator('.list .row').first()).toBeVisible(); await page.getByRole('button', { name: 'The day after' }).click(); await expect(page.getByRole('heading', { name: 'Sunday, 7 February 2027' })).toBeVisible(); });
test('the buttons on a stadium page stay where they are while it loads', async ({ page, browser, baseURL }) => {
  const before = await (await browser.newContext({ javaScriptEnabled: false, viewport: page.viewportSize() })).newPage(); await before.goto(`${baseURL}/stadium/camp-nou`);
  const left = async (p: typeof page) => Math.round((await p.getByRole('button', { name: 'Share' }).boundingBox())!.x), start = await left(before); await before.context().close();
  await page.goto('/stadium/camp-nou'); const been = page.getByRole('button', { name: 'I have been here' }); await expect(been).toBeEnabled(); expect(Math.abs((await left(page)) - start)).toBeLessThan(3);
  await been.click(); await page.reload(); await expect(page.getByRole('button', { name: 'Visited', exact: true })).toBeEnabled(); expect(Math.abs((await left(page)) - start)).toBeLessThan(3);
});

test('the stadium page shows a model that turns and has a night', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'needs a graphics card'); await page.goto('/stadium/old-trafford'); const model = page.locator('.model'), before = await model.boundingBox();
  await expect(model).toHaveAttribute('data-state', 'ready', { timeout: 25_000 }); await expect(model.locator('canvas')).toBeVisible(); expect(await model.boundingBox()).toEqual(before);
  const night = model.getByRole('button'), was = await night.textContent(); await night.click(); await expect(night).not.toHaveText(was!); await page.getByRole('application', { name: /3D model/ }).press('ArrowLeft');
});
test('links inside the site change the page without a reload', async ({ page }) => {
  await page.goto('/stadiums'); await page.evaluate(() => { (window as unknown as { kept: boolean }).kept = true; }); await page.locator('.grounds a').first().click(); await expect(page).toHaveURL(/\/stadium\//); await expect(page.locator('h1')).toBeVisible(); expect(await page.evaluate(() => (window as unknown as { kept?: boolean }).kept)).toBe(true);
});
test('the drawing comes back when the browser takes the graphics card away', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'needs a graphics card'); await page.goto('/stadium/old-trafford'); const model = page.locator('.model'); await expect(model).toHaveAttribute('data-state', 'ready', { timeout: 25_000 });
  await model.locator('canvas').evaluate((c: HTMLCanvasElement) => c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext()); await expect(model).toHaveAttribute('data-state', 'none'); await expect(model.locator('.plan')).toHaveCSS('opacity', '1');
});
