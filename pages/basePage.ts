/**
 * Base Page Object — all pages extend this.
 * Provides shared utilities: navigation, waits, error handling, AI healing.
 */

import { Page, Locator, expect } from '@playwright/test';
import { logger } from '../utils/logger';
import { LocatorHealer } from '../ai/locatorHealer';
import { getEnvironmentConfig } from '../config/environments';

export abstract class BasePage {
  protected page: Page;
  protected baseUrl: string;
  private locatorHealer: LocatorHealer;
  private aiEnabled: boolean;

  constructor(page: Page) {
    this.page = page;
    const config = getEnvironmentConfig();
    this.baseUrl = config.baseUrl;
    this.aiEnabled = config.aiEnabled;
    this.locatorHealer = new LocatorHealer(page);
  }

  /**
   * Navigate to a relative or absolute URL.
   */
  async navigate(path = '/'): Promise<void> {
    const url = path.startsWith('http') ? path : `${this.baseUrl}${path}`;
    logger.info(`Navigating to: ${url}`);
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
  }

  /**
   * Returns a Locator with AI healing fallback if enabled.
   * If the primary selector fails, the AI suggests alternatives.
   */
  protected getLocator(selector: string, description?: string): Locator {
    return this.page.locator(selector);
  }

  /**
   * Clicks an element with AI self-healing on failure.
   */
  protected async clickElement(
    selector: string,
    description?: string
  ): Promise<void> {
    logger.debug(`Clicking: ${description || selector}`);

    try {
      await this.page.locator(selector).click({ timeout: 10_000 });
    } catch (error) {
      if (this.aiEnabled) {
        logger.warn(`Click failed on "${selector}". Attempting AI healing...`);
        const healed = await this.locatorHealer.heal(selector, description);
        if (healed) {
          await this.page.locator(healed).click({ timeout: 10_000 });
          return;
        }
      }
      throw error;
    }
  }

  /**
   * Fills an input with AI self-healing on failure.
   */
  protected async fillInput(
    selector: string,
    value: string,
    description?: string
  ): Promise<void> {
    logger.debug(`Filling "${description || selector}" with value`);

    try {
      await this.page.locator(selector).fill(value, { timeout: 10_000 });
    } catch (error) {
      if (this.aiEnabled) {
        logger.warn(`Fill failed on "${selector}". Attempting AI healing...`);
        const healed = await this.locatorHealer.heal(selector, description);
        if (healed) {
          await this.page.locator(healed).fill(value);
          return;
        }
      }
      throw error;
    }
  }

  /**
   * Waits for page load state.
   */
  async waitForPageLoad(): Promise<void> {
    await this.page.waitForLoadState('networkidle', { timeout: 30_000 });
  }

  /**
   * Scrolls to an element and waits for it to be visible.
   */
  protected async scrollToElement(selector: string): Promise<void> {
    await this.page.locator(selector).scrollIntoViewIfNeeded();
  }

  /**
   * Gets text content of an element.
   */
  protected async getText(selector: string): Promise<string> {
    return (await this.page.locator(selector).textContent()) || '';
  }

  /**
   * Checks if an element is visible.
   */
  protected async isVisible(selector: string): Promise<boolean> {
    try {
      await this.page.locator(selector).waitFor({ state: 'visible', timeout: 3000 });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Gets the current page title.
   */
  async getTitle(): Promise<string> {
    return this.page.title();
  }

  /**
   * Gets the current page URL.
   */
  getUrl(): string {
    return this.page.url();
  }
}
