import fs from 'node:fs';
import { defineConfig, devices } from '@playwright/test';
const PORT = 3418, gpu = { args: process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
// A Firefox of the project's own, for a computer where the shared copy is damaged: see README.
const own = process.env.FLOODLIT_FIREFOX ?? (fs.existsSync('logs/browsers') ? fs.globSync('logs/browsers/firefox-*/firefox/firefox.exe')[0] : undefined);
/** Runs against the production build, without a data key, on a port of its own. */
export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, workers: 3, timeout: 45_000, expect: { timeout: 12_000 }, reporter: [['list']], outputDir: 'test-results',
  use: { baseURL: `http://localhost:${PORT}`, timezoneId: 'Asia/Kolkata', trace: 'retain-on-failure' },
  webServer: { command: `npx next start -p ${PORT}`, url: `http://localhost:${PORT}/how-it-works`, reuseExistingServer: false, env: { FOOTBALL_DATA_KEY: '' } },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], launchOptions: gpu } },
    { name: 'phone', testMatch: /(pages|globe)\.spec/, use: { ...devices['Pixel 7'], viewport: { width: 360, height: 760 }, launchOptions: gpu } },
    { name: 'firefox', testMatch: /(features|plain)\.spec/, use: { ...devices['Desktop Firefox'], ...(own ? { launchOptions: { executablePath: own } } : {}) } },
    { name: 'webkit', testMatch: /(features|plain)\.spec/, use: { ...devices['Desktop Safari'] } },
  ],
});
