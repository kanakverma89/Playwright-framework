/**
 * Cart Page Object.
 */

import { Page } from '@playwright/test';
import { BasePage } from './basePage';
import { logger } from '../utils/logger';

export interface CartItem {
  name: string;
  price: string;
  quantity: string;
  total: string;
}

export class CartPage extends BasePage {
  private readonly cartTable = '#cart_info_table';
  private readonly cartRows = '#cart_info_table tbody tr';
  private readonly proceedToCheckoutBtn = 'a.btn.btn-default.check_out';
  private readonly emptyCartMsg = '#empty_cart';
  private readonly registerLoginLink = '.modal-body a:has-text("Register / Login")';

  constructor(page: Page) {
    super(page);
  }

  async goto(): Promise<void> {
    await this.navigate('/view_cart');
    await this.waitForPageLoad();
  }

  /**
   * Get all items currently in the cart.
   */
  async getCartItems(): Promise<CartItem[]> {
    await this.page.waitForSelector(this.cartTable, { timeout: 10_000 });
    const rows = await this.page.locator(this.cartRows).all();
    const items: CartItem[] = [];

    for (const row of rows) {
      const name = await row.locator('.cart_description h4 a').textContent() || '';
      const price = await row.locator('.cart_price p').textContent() || '';
      const quantity = await row.locator('.cart_quantity button').textContent() || '';
      const total = await row.locator('.cart_total p').textContent() || '';
      items.push({ name: name.trim(), price: price.trim(), quantity: quantity.trim(), total: total.trim() });
    }

    logger.info(`Cart contains ${items.length} item(s)`);
    return items;
  }

  /**
   * Remove a product from the cart.
   */
  async removeProduct(productId: number): Promise<void> {
    await this.clickElement(`a.cart_quantity_delete[data-id="${productId}"]`, `Remove product ${productId}`);
    await this.page.waitForTimeout(1000); // wait for DOM update
  }

  /**
   * Proceed to checkout.
   */
  async proceedToCheckout(): Promise<void> {
    await this.clickElement(this.proceedToCheckoutBtn, 'Proceed to checkout button');
    logger.info('Proceeding to checkout...');
  }

  /**
   * Click "Register / Login" in the checkout modal (if shown).
   */
  async clickRegisterLogin(): Promise<void> {
    await this.clickElement(this.registerLoginLink, 'Register/Login modal link');
    await this.waitForPageLoad();
  }

  /**
   * Check if cart is empty.
   */
  async isCartEmpty(): Promise<boolean> {
    return this.isVisible(this.emptyCartMsg);
  }

  /**
   * Get number of items in cart.
   */
  async getItemCount(): Promise<number> {
    return this.page.locator(this.cartRows).count();
  }
}
