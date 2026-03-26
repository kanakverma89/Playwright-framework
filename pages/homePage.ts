/**
 * Home Page Object for AutomationExercise.com
 */

import { Page } from '@playwright/test';
import { BasePage } from './basePage';
import { logger } from '../utils/logger';

export class HomePage extends BasePage {
  // Locators using robust selectors (aria, text, test-ids preferred)
  private readonly navBar = 'header';
  private readonly loginSignupLink = 'a[href="/login"]';
  private readonly loggedInAsText = 'a:has-text("Logged in as")';
  private readonly logoutLink = 'a[href="/logout"]';
  private readonly deleteAccountLink = 'a[href="/delete_account"]';
  private readonly productsLink = 'a[href="/products"]';
  private readonly cartLink = 'a[href="/view_cart"]';
  private readonly homeLink = 'a[href="/"]';
  private readonly subscriptionEmailInput = '#susbscribe_email';
  private readonly subscriptionSubmitBtn = '#subscribe';
  private readonly subscriptionSuccessMsg = '#success-subscribe';
  private readonly scrollUpBtn = '#scrollUp';
  private readonly featuredItemsSection = '.features_items';

  constructor(page: Page) {
    super(page);
  }

  /**
   * Navigate to home page.
   */
  async goto(): Promise<void> {
    await this.navigate('/');
    await this.waitForPageLoad();
  }

  /**
   * Click "Signup / Login" in navigation.
   */
  async clickLoginSignup(): Promise<void> {
    await this.clickElement(this.loginSignupLink, 'Login/Signup nav link');
  }

  /**
   * Verify user is logged in by checking the "Logged in as" text.
   */
  async isLoggedIn(): Promise<boolean> {
    return this.isVisible(this.loggedInAsText);
  }

  /**
   * Get the logged-in username from the nav.
   */
  async getLoggedInUsername(): Promise<string> {
    const text = await this.getText(this.loggedInAsText);
    // Text format: "Logged in as Username"
    return text.replace('Logged in as', '').trim();
  }

  /**
   * Logout the current user.
   */
  async logout(): Promise<void> {
    await this.clickElement(this.logoutLink, 'Logout link');
    await this.waitForPageLoad();
    logger.info('User logged out successfully');
  }

  /**
   * Navigate to Products page.
   */
  async goToProducts(): Promise<void> {
    await this.clickElement(this.productsLink, 'Products nav link');
    await this.waitForPageLoad();
  }

  /**
   * Navigate to Cart.
   */
  async goToCart(): Promise<void> {
    await this.clickElement(this.cartLink, 'Cart nav link');
    await this.waitForPageLoad();
  }

  /**
   * Subscribe to newsletter.
   */
  async subscribeToNewsletter(email: string): Promise<void> {
    await this.scrollToElement(this.subscriptionEmailInput);
    await this.fillInput(this.subscriptionEmailInput, email, 'Subscription email');
    await this.clickElement(this.subscriptionSubmitBtn, 'Subscribe button');
    logger.info(`Subscribed with email: ${email}`);
  }

  /**
   * Verify subscription success message.
   */
  async isSubscriptionSuccessful(): Promise<boolean> {
    return this.isVisible(this.subscriptionSuccessMsg);
  }

  /**
   * Verify featured products section is visible.
   */
  async areFeaturedProductsVisible(): Promise<boolean> {
    return this.isVisible(this.featuredItemsSection);
  }
}
