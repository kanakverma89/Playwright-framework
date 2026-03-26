/**
 * Products Page Object.
 */

import { Page } from '@playwright/test';
import { BasePage } from './basePage';
import { logger } from '../utils/logger';

export class ProductsPage extends BasePage {
  private readonly allProductsHeading = '.features_items h2.title';
  private readonly productsList = '.features_items .col-sm-4';
  private readonly searchInput = '#search_product';
  private readonly searchButton = '#submit_search';
  private readonly searchResultsHeading = '.features_items h2.title';
  private readonly continueShoppingButton = 'button:has-text("Continue Shopping")';
  private readonly viewCartLink = 'u:has-text("View Cart")';

  constructor(page: Page) {
    super(page);
  }

  async goto(): Promise<void> {
    await this.navigate('/products');
    await this.waitForPageLoad();
  }

  /**
   * Hover over a product card and click "Add to Cart".
   */
  async addProductToCart(productId: number): Promise<void> {
    const addToCartBtn = this.page.locator(`a[data-product-id="${productId}"].add-to-cart`).first();
    logger.info(`Adding product ${productId} to cart`);

    // Hover the parent product card to reveal the button
    await addToCartBtn.scrollIntoViewIfNeeded();
    await addToCartBtn.click({ force: true });
    await this.waitForModal();
  }

  /**
   * Wait for and handle the "Added to cart" modal.
   */
  async waitForModal(): Promise<void> {
    await this.page.waitForSelector('.modal-body', { state: 'visible', timeout: 10_000 });
  }

  /**
   * Click "Continue Shopping" in the modal.
   */
  async continueShopping(): Promise<void> {
    await this.clickElement(this.continueShoppingButton, 'Continue Shopping modal button');
    await this.page.waitForSelector('.modal-body', { state: 'hidden', timeout: 5000 });
  }

  /**
   * Click "View Cart" in the modal.
   */
  async viewCart(): Promise<void> {
    await this.page.locator('.modal-body').locator(this.viewCartLink).click();
    await this.waitForPageLoad();
  }

  /**
   * Search for a product.
   */
  async searchProduct(query: string): Promise<void> {
    await this.fillInput(this.searchInput, query, 'Product search input');
    await this.clickElement(this.searchButton, 'Search button');
    await this.waitForPageLoad();
    logger.info(`Searched for product: ${query}`);
  }

  /**
   * Get count of currently displayed products.
   */
  async getProductCount(): Promise<number> {
    return this.page.locator(this.productsList).count();
  }
}
