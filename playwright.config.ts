import { defineConfig, devices } from '@playwright/test';
import { getEnvironmentConfig } from './config/environments';
import * as dotenv from 'dotenv';

// Load environment-specific .env file
dotenv.config({ path: `.env.${process.env.TEST_ENV || 'qa'}` });

const envConfig = getEnvironmentConfig();

export default defineConfig({
  // Test directory
  testDir: './tests',

  // Maximum time one test can run
  // Set to 120s to accommodate AI self-healing via local Ollama (cold start ~45s)
  timeout: 120_000,

  // Run tests in parallel
  fullyParallel: true,

  // Fail the build on CI if you accidentally left test.only in the source code
  forbidOnly: !!process.env.CI,

  // Retry on CI only
  retries: process.env.CI ? 2 : 1,

  // Opt out of parallel tests on CI
  workers: process.env.CI ? 4 : undefined,

  // Global test timeout
  expect: {
    timeout: 10_000,
  },

  // Reporter configuration
  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
    ['json', { outputFile: 'test-results/results.json' }],
    // Uncomment for Allure: ['allure-playwright']
  ],

  use: {
    // Base URL from environment config
    baseURL: envConfig.baseUrl,

    // Collect trace when retrying the failed test
    trace: 'on-first-retry',

    // Screenshot on failure
    screenshot: 'only-on-failure',

    // Video on failure
    video: 'on-first-retry',

    // Global navigation timeout
    navigationTimeout: 30_000,

    // Action timeout
    actionTimeout: 15_000,

    // Extra HTTP headers
    extraHTTPHeaders: {
      'Accept-Language': 'en-US,en;q=0.9',
    },
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
    },
    // API tests run without browser
    {
      name: 'api',
      testMatch: '**/api/**/*.spec.ts',
      use: {
        baseURL: envConfig.apiBaseUrl,
      },
    },
  ],

  // Output folder for test artifacts
  outputDir: 'test-results/',

  // Global setup / teardown
  globalSetup: './config/globalSetup.ts',
  globalTeardown: './config/globalTeardown.ts',
});