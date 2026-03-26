/**
 * Global setup runs once before all tests.
 * Use for: DB seeding, auth state setup, service health checks.
 */

import { chromium, FullConfig } from '@playwright/test';
import { logger } from '../utils/logger';
import { getEnvironmentConfig } from './environments';

async function globalSetup(config: FullConfig): Promise<void> {
  const envConfig = getEnvironmentConfig();
  logger.info(`🚀 Starting test suite on environment: ${envConfig.env.toUpperCase()}`);
  logger.info(`🌐 Base URL: ${envConfig.baseUrl}`);

  // Verify the site is reachable before running tests
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    const response = await page.goto(envConfig.baseUrl, { timeout: 30_000 });
    if (!response || response.status() >= 500) {
      throw new Error(`Site returned status ${response?.status()} — aborting test run.`);
    }
    logger.info(`✅ Site health check passed (status: ${response.status()})`);
  } catch (error) {
    logger.error(`❌ Site health check failed: ${error}`);
    throw error;
  } finally {
    await browser.close();
  }
}

export default globalSetup;
