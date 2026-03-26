/**
 * Checkout Page Object.
 * Covers address review, order comment, and payment.
 */

import { Page } from '@playwright/test';
import { BasePage } from './basePage';
import { logger } from '../utils/logger';

export class CheckoutPage extends BasePage {
  // Address sections
  private readonly deliveryAddressSection = '#address_delivery';
  private readonly billingAddressSection = '#address_invoice';

  // Order review
  private readonly orderItemsTable = '#cart_info';
  private readonly orderCommentTextarea = 'textarea.form-control';
  private readonly placeOrderButton = 'a.btn.btn-default.check_out';

  // Payment form
  private readonly cardNameInput = 'input[data-qa="name-on-card"]';
  private readonly cardNumberInput = 'input[data-qa="card-number"]';
  private readonly cvcInput = 'input[data-qa="cvc"]';
  private readonly expiryMonthInput = 'input[data-qa="expiry-month"]';
  private readonly expiryYearInput = 'input[data-qa="expiry-year"]';
  private readonly payAndConfirmButton = 'button[data-qa="pay-button"]';

  // Confirmation
  private readonly orderSuccessAlert = 'p:has-text("Congratulations!")';
  private readonly orderSuccessSection = '#form';

  constructor(page: Page) {
    super(page);
  }

  /**
   * Enter order comment and place the order.
   */
  async placeOrder(comment = 'Automated test order'): Promise<void> {
    logger.info('Placing order...');
    await this.fillInput(this.orderCommentTextarea, comment, 'Order comment');
    await this.clickElement(this.placeOrderButton, 'Place Order button');
    await this.waitForPageLoad();
  }

  /**
   * Fill in the payment form.
   */
  async fillPaymentForm(
    cardName: string,
    cardNumber: string,
    cvc: string,
    expiryMonth: string,
    expiryYear: string
  ): Promise<void> {
    logger.info('Filling payment form...');
    await this.fillInput(this.cardNameInput, cardName, 'Card name');
    await this.fillInput(this.cardNumberInput, cardNumber, 'Card number');
    await this.fillInput(this.cvcInput, cvc, 'CVC');
    await this.fillInput(this.expiryMonthInput, expiryMonth, 'Expiry month');
    await this.fillInput(this.expiryYearInput, expiryYear, 'Expiry year');
  }

  /**
   * Click "Pay and Confirm Order".
   */
  async confirmPayment(): Promise<void> {
    await this.clickElement(this.payAndConfirmButton, 'Pay and Confirm button');
    await this.waitForPageLoad();
    logger.info('Payment submitted');
  }

  /**
   * Verify the order was successfully placed.
   */
  async isOrderSuccessful(): Promise<boolean> {
    return this.isVisible(this.orderSuccessAlert);
  }

  /**
   * Get the delivery address details.
   */
  async getDeliveryAddress(): Promise<string> {
    return this.getText(this.deliveryAddressSection);
  }
}
