/**
 * Cart UI Tests.
 * Tags: @smoke @regression @cart
 */

import { test, expect } from '../../fixtures/baseFixtures';
import { staticUsers, products } from '../../config/testData';

test.describe('Shopping Cart', () => {
  // Log in before cart tests
  test.beforeEach(async ({ loginPage, homePage }) => {
    await loginPage.goto();
    await loginPage.login(staticUsers.validUser.email, staticUsers.validUser.password);
    expect(await homePage.isLoggedIn()).toBeTruthy();
  });

  test('@smoke - should add a product to cart', async ({ homePage, productsPage, cartPage }) => {
    await homePage.goToProducts();
    await productsPage.addProductToCart(products.blueTop.id);
    await productsPage.viewCart();

    const cartItems = await cartPage.getCartItems();
    expect(cartItems.length).toBeGreaterThan(0);
    expect(cartItems[0].name).toContain(products.blueTop.name);
  });

  test('@regression - should add multiple products to cart', async ({
    homePage,
    productsPage,
    cartPage,
  }) => {
    await homePage.goToProducts();

    // Add first product
    await productsPage.addProductToCart(products.blueTop.id);
    await productsPage.continueShopping();

    // Add second product
    await productsPage.addProductToCart(products.menTshirt.id);
    await productsPage.viewCart();

    const itemCount = await cartPage.getItemCount();
    expect(itemCount).toBe(2);
  });

  test('@regression - should display correct product details in cart', async ({
    homePage,
    productsPage,
    cartPage,
  }) => {
    await homePage.goToProducts();
    await productsPage.addProductToCart(products.blueTop.id);
    await productsPage.viewCart();

    const items = await cartPage.getCartItems();
    expect(items[0].name).toBeTruthy();
    expect(items[0].price).toMatch(/Rs\.\s*\d+/);
    expect(items[0].quantity).toBe('1');
  });

  test('@regression - cart should be accessible from navigation', async ({
    homePage,
    cartPage,
  }) => {
    await homePage.goto();
    await homePage.goToCart();

    // Cart page should load regardless of empty state
    expect(cartPage.getUrl()).toContain('view_cart');
  });
});
