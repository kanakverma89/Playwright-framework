/**
 * Base test fixtures.
 * Extends Playwright's test with custom fixtures for pages, API clients, and context.
 */

import { test as base, Page, BrowserContext } from '@playwright/test';
import { HomePage } from '../pages/homePage';
import { LoginPage } from '../pages/loginPage';
import { ProductsPage } from '../pages/productsPage';
import { CartPage } from '../pages/cartPage';
import { CheckoutPage } from '../pages/checkoutPage';
import { ApiClient } from '../api/apiClient';
import { MCPAgent } from '../mcp/agent';
import { logger } from '../utils/logger';
import { getEnvironmentConfig } from '../config/environments';

export type Fixtures = {
  // Page objects
  homePage: HomePage;
  loginPage: LoginPage;
  productsPage: ProductsPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;

  // API client
  apiClient: ApiClient;

  // MCP agent
  mcpAgent: MCPAgent;

  // Authenticated context (pre-logged-in)
  authenticatedPage: Page;
};

/**
 * Custom test instance with all fixtures injected.
 */
export const test = base.extend<Fixtures>({
  // Page object fixtures — auto-instantiated per test
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  productsPage: async ({ page }, use) => {
    await use(new ProductsPage(page));
  },

  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },

  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },

  // API client fixture
  apiClient: async ({ request }, use) => {
    const config = getEnvironmentConfig();
    await use(new ApiClient(request, config.apiBaseUrl));
  },

  // MCP agent fixture — provides intelligent test orchestration
  mcpAgent: async ({}, use) => {
    const agent = new MCPAgent();
    await use(agent);
    await agent.flush(); // Persist context after each test
  },

  // Pre-authenticated page fixture — logs in before the test
  authenticatedPage: async ({ page, browser }, use) => {
    const config = getEnvironmentConfig();
    const loginPage = new LoginPage(page);
    const homePage = new HomePage(page);

    await loginPage.goto();
    await loginPage.login(config.credentials.email, config.credentials.password);

    const isLoggedIn = await homePage.isLoggedIn();
    if (!isLoggedIn) {
      logger.error('Pre-authentication failed — test will run unauthenticated');
    } else {
      logger.info('Pre-authentication successful');
    }

    await use(page);
  },
});

export { expect } from '@playwright/test';
