import { test as plain } from '@playwright/test';
import { expect, test } from './help';
plain('a failed feed is said plainly, and never shown as a day without football', async ({ page }) => {
  await page.route('**/api/**', (r) => r.fulfill({ status: 503, body: '{}' })); await page.goto('/'); await expect(page.locator('h1')).toHaveText('Matches could not load'); await page.getByRole('button', { name: 'Match list' }).click(); await expect(page.locator('.listing')).toContainText('could not load'); await expect(page.locator('.listing')).not.toContainText('No matches');
  await page.goto('/matches'); await expect(page.getByText('Matches could not load')).toBeVisible();
});
test('a day without football says so', async ({ page }) => { await page.goto('/?at=2027-07-15T12:00Z'); await expect(page.locator('h1')).toContainText('No matches'); await page.getByRole('button', { name: 'Match list' }).click(); await expect(page.locator('.listing')).toContainText('No matches in our leagues on this day'); });
