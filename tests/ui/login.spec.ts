/**
 * Login UI Tests — covers positive, negative, and registration flows.
 * Tags: @smoke @regression @auth
 */

import { test, expect } from '../../fixtures/baseFixtures';
import { generateUser, staticUsers } from '../../config/testData';

test.describe('Login & Authentication', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('@smoke - should login with valid credentials', async ({ loginPage, homePage }) => {
    await loginPage.login(staticUsers.validUser.email, staticUsers.validUser.password);
    expect(await homePage.isLoggedIn()).toBeTruthy();
    const username = await homePage.getLoggedInUsername();
    expect(username).toContain(staticUsers.validUser.name);
  });

  test('@regression - should show error for invalid credentials', async ({ loginPage }) => {
    await loginPage.login(staticUsers.invalidUser.email, staticUsers.invalidUser.password);
    const errorMessage = await loginPage.getLoginError();
    expect(errorMessage).toContain('Your email or password is incorrect');
  });

  test('@regression - should register a new user successfully', async ({
    loginPage,
    homePage,
  }) => {
    const newUser = generateUser();

    // Step 1: Fill signup form
    await loginPage.fillSignupForm(newUser.name, newUser.email);

    // Step 2: Fill full registration form
    await loginPage.fillRegistrationForm(newUser);

    // Step 3: Verify account created
    expect(await loginPage.isAccountCreated()).toBeTruthy();

    // Step 4: Continue to home page
    await loginPage.clickContinue();

    // Step 5: Verify logged in
    expect(await homePage.isLoggedIn()).toBeTruthy();
  });

  test('@regression - should logout successfully', async ({ loginPage, homePage }) => {
    await loginPage.login(staticUsers.validUser.email, staticUsers.validUser.password);
    expect(await homePage.isLoggedIn()).toBeTruthy();

    await homePage.logout();

    // After logout, "Signup / Login" should be visible again
    expect(await homePage.isLoggedIn()).toBeFalsy();
  });

  test('@regression - should not allow duplicate email registration', async ({ loginPage }) => {
    // Try to register with an already-registered email
    await loginPage.fillSignupForm(
      staticUsers.validUser.name,
      staticUsers.validUser.email
    );

    expect(await loginPage.isEmailAlreadyRegistered()).toBeTruthy();
  });
});
