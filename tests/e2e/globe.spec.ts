import { expect, ready, test } from './help';
test('search opens a ground, Escape closes it', async ({ page }) => {
  await page.goto('/'); await ready(page); const s = page.getByRole('combobox', { name: /Search stadiums/ }); await s.fill('bombonera'); await expect(page.getByRole('option').first()).toContainText('Bombonera'); await s.press('Enter');
  const card = page.getByRole('dialog'); await expect(card).toContainText('La Bombonera'); await expect(card).toBeFocused(); await page.keyboard.press('Escape'); await expect(card).toBeHidden();
});
test('the replay always says that it is one', async ({ page }) => {
  await page.goto('/?mode=replay&at=2026-09-19T14:40:00Z'); await ready(page); await expect(page.locator('.lead .tag')).toHaveText('Replay'); await expect(page.locator('h1')).toContainText('in play'); await page.getByRole('button', { name: 'Match list' }).click(); await expect(page.getByRole('heading', { name: 'Recorded matches' })).toBeVisible(); await page.locator('.listing .row').first().click(); await expect(page.getByRole('dialog')).toContainText('Replay of a recorded match from 19 September 2026');
});
test('another day shows its matches without claiming that they are being played', async ({ page }) => {
  await page.goto('/?at=2027-02-06T15:30Z'); await ready(page); await expect(page.locator('.lead .tag')).toHaveText('Looking ahead'); await page.getByRole('button', { name: 'Match list' }).click(); await expect(page.locator('.listing .row').first()).toBeVisible(); await expect(page.locator('.listing .mark:is([data-state=live],[data-state=half-time])')).toHaveCount(0); await expect(page.locator('.listing .row').filter({ hasText: /Full time|No live score|Half-time/ })).toHaveCount(0);
});
test('a whole day plays and can be paused', async ({ page }) => {
  await page.goto('/?mode=replay&at=2026-09-19T12:00:00Z'); await ready(page); const c = page.locator('output.clock'), a = await c.textContent(); await page.getByRole('button', { name: 'Play the replay' }).click(); await expect(c).not.toHaveText(a!); await page.getByRole('button', { name: 'Pause' }).click(); const b = await c.textContent(); await page.waitForTimeout(600); await expect(c).toHaveText(b!);
});
test('a shared trip link draws the trip', async ({ page }) => {
  await page.goto('/?trip=1&at=2027-01-07T14:00Z&ground=jawaharlal-nehru-stadium-delhi'); await ready(page); await expect(page.locator('.card .trip')).toHaveAttribute('aria-pressed', 'true');
});
test('wall mode hides the controls, keeps the credits and ends with a key', async ({ page }) => {
  await page.goto('/?mode=replay&at=2026-09-19T14:40:00Z&wall=1'); await ready(page); await expect(page.locator('.wall-match')).toBeVisible(); await expect(page.locator('.lead')).toBeHidden(); await expect(page.locator('.daybar')).toBeHidden(); await expect(page.locator('.credit')).toBeVisible(); await expect(page.locator('.wall')).toContainText('Replay'); await page.waitForTimeout(600); await page.keyboard.press('a'); await expect(page.locator('.lead')).toBeVisible();
});
test('crowd sound is off until asked for, and grows near a match', async ({ page }) => {
  await page.goto('/?mode=replay&at=2026-09-19T14:40:00Z'); await ready(page); const level = () => page.evaluate(() => (window as unknown as { __crowd?: { now: number } }).__crowd?.now ?? null); expect(await level()).toBeNull(); await page.getByRole('button', { name: /Filters/ }).click(); await page.getByLabel(/Crowd sound/).check(); await expect.poll(level).not.toBeNull();
  const move = (z: number) => page.evaluate((zoom) => (window as unknown as { __globe: { flyTo(a: number, b: number, c: number): void; map: { jumpTo(o: object): void } } }).__globe.map.jumpTo({ center: [-1.5, 53], zoom }), z); await move(1.2); await page.waitForTimeout(700); const far = (await level())!; await move(6); await expect.poll(level).toBeGreaterThan(far);
});
