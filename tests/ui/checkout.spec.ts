/**
 * Checkout Flow UI Tests.
 * Tags: @regression @checkout @e2e
 */

import { test, expect } from '../../fixtures/baseFixtures';
import { staticUsers, products, paymentData } from '../../config/testData';

test.describe('Checkout Flow', () => {
  test.beforeEach(async ({ loginPage, homePage }) => {
    await loginPage.goto();
    await loginPage.login(staticUsers.validUser.email, staticUsers.validUser.password);
    expect(await homePage.isLoggedIn()).toBeTruthy();
  });

  test('@regression - should complete full checkout flow', async ({
    homePage,
    productsPage,
    cartPage,
    checkoutPage,
  }) => {
    // Step 1: Add product to cart
    await homePage.goToProducts();
    await productsPage.addProductToCart(products.blueTop.id);
    await productsPage.viewCart();

    // Step 2: Verify cart
    const cartItems = await cartPage.getCartItems();
    expect(cartItems.length).toBeGreaterThan(0);

    // Step 3: Proceed to checkout
    await cartPage.proceedToCheckout();

    // Step 4: Place order (add comment)
    await checkoutPage.placeOrder('Test order - automated');

    // Step 5: Fill payment details
    await checkoutPage.fillPaymentForm(
      paymentData.cardName,
      paymentData.cardNumber,
      paymentData.cvc,
      paymentData.expiryMonth,
      paymentData.expiryYear
    );

    // Step 6: Confirm payment
    await checkoutPage.confirmPayment();

    // Step 7: Verify success
    expect(await checkoutPage.isOrderSuccessful()).toBeTruthy();
  });

  test('@regression - should display correct delivery address at checkout', async ({
    homePage,
    productsPage,
    cartPage,
    checkoutPage,
  }) => {
    await homePage.goToProducts();
    await productsPage.addProductToCart(products.blueTop.id);
    await productsPage.viewCart();
    await cartPage.proceedToCheckout();

    const address = await checkoutPage.getDeliveryAddress();
    expect(address).toBeTruthy();
    expect(address.length).toBeGreaterThan(10);
  });
});
