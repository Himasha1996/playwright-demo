import { defineConfig, devices } from '@playwright/test';
import { env } from './src/config/env';

const isCI = !!process.env.CI;
// Requirement: retry each failed test 3 times in CI. Locally 0 so failures surface fast; override with RETRIES=n.
const retries = process.env.RETRIES !== undefined ? Number(process.env.RETRIES) : isCI ? 3 : 0;
// BROWSERS=all adds Firefox and WebKit to the UI project (used by the nightly regression).
const allBrowsers = process.env.BROWSERS === 'all';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  retries,
  workers: isCI ? 2 : undefined,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    [
      'allure-playwright',
      {
        resultsDir: 'allure-results',
        detail: true,
        suiteTitle: true,
        environmentInfo: {
          TEST_ENV: env.name,
          UI_BASE_URL: env.uiBaseUrl,
          API_BASE_URL: env.apiBaseUrl,
          RETRIES: String(retries),
          NODE: process.version,
        },
      },
    ],
    ...(isCI ? ([['github']] as const) : []),
  ],
  use: {
    baseURL: env.uiBaseUrl, // UI pages; API calls use the api fixture, which targets API_BASE_URL
    testIdAttribute: 'data-test',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [
    {
      name: 'api',
      testDir: './tests/api',
    },
    {
      name: 'db',
      testDir: './tests/db',
      use: { ...devices['Desktop Chrome'] }, // some DB tests drive the UI first
    },
    {
      name: 'ui',
      testDir: './tests/ui',
      use: { ...devices['Desktop Chrome'] },
    },
    ...(allBrowsers
      ? [
          { name: 'ui-firefox', testDir: './tests/ui', use: { ...devices['Desktop Firefox'] } },
          { name: 'ui-webkit', testDir: './tests/ui', use: { ...devices['Desktop Safari'] } },
        ]
      : []),
  ],
});
