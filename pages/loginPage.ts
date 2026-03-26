/**
 * Login Page Object.
 * Handles both Login and Registration (signup) flows.
 */

import { Page, expect } from '@playwright/test';
import { BasePage } from './basePage';
import { UserData } from '../config/testData';
import { logger } from '../utils/logger';

export class LoginPage extends BasePage {
  // Login form locators
  private readonly loginFormHeading = '.login-form h2';
  private readonly loginEmailInput = 'input[data-qa="login-emailkk"]';
  private readonly loginPasswordInput = 'input[data-qa="login-password"]';
  private readonly loginButton = 'button[data-qa="login-button"]';
  private readonly loginErrorMsg = '.login-form p';

  // Signup form locators
  private readonly signupFormHeading = '.signup-form h2';
  private readonly signupNameInput = 'input[data-qa="signup-name"]';
  private readonly signupEmailInput = 'input[data-qa="signup-email"]';
  private readonly signupButton = 'button[data-qa="signup-button"]';
  private readonly signupErrorMsg = '.signup-form p';

  // Registration form (account info page)
  private readonly titleMrRadio = '#id_gender1';
  private readonly titleMrsRadio = '#id_gender2';
  private readonly regPasswordInput = 'input[data-qa="password"]';
  private readonly birthDaySelect = 'select[data-qa="days"]';
  private readonly birthMonthSelect = 'select[data-qa="months"]';
  private readonly birthYearSelect = 'select[data-qa="years"]';
  private readonly newsletterCheckbox = '#newsletter';
  private readonly offersCheckbox = '#optin';
  private readonly firstNameInput = 'input[data-qa="first_name"]';
  private readonly lastNameInput = 'input[data-qa="last_name"]';
  private readonly companyInput = 'input[data-qa="company"]';
  private readonly addressInput = 'input[data-qa="address"]';
  private readonly address2Input = 'input[data-qa="address2"]';
  private readonly countrySelect = 'select[data-qa="country"]';
  private readonly stateInput = 'input[data-qa="state"]';
  private readonly cityInput = 'input[data-qa="city"]';
  private readonly zipcodeInput = 'input[data-qa="zipcode"]';
  private readonly mobileInput = 'input[data-qa="mobile_number"]';
  private readonly createAccountButton = 'button[data-qa="create-account"]';

  // Confirmation
  private readonly accountCreatedHeading = 'h2[data-qa="account-created"]';
  private readonly continueButton = 'a[data-qa="continue-button"]';

  constructor(page: Page) {
    super(page);
  }

  async goto(): Promise<void> {
    await this.navigate('/login');
    await this.waitForPageLoad();
  }

  /**
   * Log in with email and password.
   */
  async login(email: string, password: string): Promise<void> {
    logger.info(`Logging in as: ${email}`);
    await this.fillInput(this.loginEmailInput, email, 'Login email');
    await this.fillInput(this.loginPasswordInput, password, 'Login password');
    await this.clickElement(this.loginButton, 'Login button');
    await this.waitForPageLoad();
  }

  /**
   * Fill signup form (step 1 — name & email).
   */
  async fillSignupForm(name: string, email: string): Promise<void> {
    logger.info(`Signing up with name: ${name}, email: ${email}`);
    await this.fillInput(this.signupNameInput, name, 'Signup name');
    await this.fillInput(this.signupEmailInput, email, 'Signup email');
    await this.clickElement(this.signupButton, 'Signup button');
    await this.waitForPageLoad();
  }

  /**
   * Fill the full account registration form (step 2).
   */
  async fillRegistrationForm(user: UserData): Promise<void> {
    logger.info('Filling registration form...');

    // Title
    if (user.title === 'Mr') {
      await this.clickElement(this.titleMrRadio, 'Mr title');
    } else {
      await this.clickElement(this.titleMrsRadio, 'Mrs title');
    }

    // Password and DOB
    await this.fillInput(this.regPasswordInput, user.password, 'Password');
    await this.page.selectOption(this.birthDaySelect, user.birthDay);
    await this.page.selectOption(this.birthMonthSelect, user.birthMonth);
    await this.page.selectOption(this.birthYearSelect, user.birthYear);

    // Optional checkboxes
    await this.page.locator(this.newsletterCheckbox).check();
    await this.page.locator(this.offersCheckbox).check();

    // Address info
    await this.fillInput(this.firstNameInput, user.firstName, 'First name');
    await this.fillInput(this.lastNameInput, user.lastName, 'Last name');
    if (user.company) {
      await this.fillInput(this.companyInput, user.company, 'Company');
    }
    await this.fillInput(this.addressInput, user.address, 'Address');
    if (user.address2) {
      await this.fillInput(this.address2Input, user.address2, 'Address 2');
    }
    await this.page.selectOption(this.countrySelect, user.country);
    await this.fillInput(this.stateInput, user.state, 'State');
    await this.fillInput(this.cityInput, user.city, 'City');
    await this.fillInput(this.zipcodeInput, user.zipcode, 'Zipcode');
    await this.fillInput(this.mobileInput, user.mobileNumber, 'Mobile');

    // Submit
    await this.clickElement(this.createAccountButton, 'Create account button');
    await this.waitForPageLoad();
  }

  /**
   * Click Continue after account creation.
   */
  async clickContinue(): Promise<void> {
    await this.clickElement(this.continueButton, 'Continue button');
    await this.waitForPageLoad();
  }

  /**
   * Verify account created heading is shown.
   */
  async isAccountCreated(): Promise<boolean> {
    return this.isVisible(this.accountCreatedHeading);
  }

  /**
   * Get login error message.
   */
  async getLoginError(): Promise<string> {
    return this.getText(this.loginErrorMsg);
  }

  /**
   * Check if email already registered error is shown.
   */
  async isEmailAlreadyRegistered(): Promise<boolean> {
    const error = await this.getText(this.signupErrorMsg);
    return error.toLowerCase().includes('email address already exist');
  }
}
