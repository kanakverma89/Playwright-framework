/**
 * Centralized test data management.
 * Uses factory functions to generate unique test data per run.
 */

import { faker } from '@faker-js/faker';

export interface UserData {
  name: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  company?: string;
  address: string;
  address2?: string;
  country: string;
  state: string;
  city: string;
  zipcode: string;
  mobileNumber: string;
  title: 'Mr' | 'Mrs';
  birthDay: string;
  birthMonth: string;
  birthYear: string;
}

export interface ProductData {
  id: number;
  name: string;
  quantity: number;
}

/**
 * Generate a unique user with realistic fake data.
 */
export function generateUser(overrides: Partial<UserData> = {}): UserData {
  const firstName = faker.person.firstName('male');
  const lastName = faker.person.lastName();
  const timestamp = Date.now();

  return {
    name: `${firstName} ${lastName}`,
    email: `test_${timestamp}@testmail.com`,
    password: 'Test@12345!',
    firstName,
    lastName,
    company: faker.company.name(),
    address: faker.location.streetAddress(),
    address2: faker.location.secondaryAddress(),
    country: 'United States',
    state: 'California',
    city: 'Los Angeles',
    zipcode: '90001',
    mobileNumber: '5551234567',
    title: 'Mr',
    birthDay: '15',
    birthMonth: '6',
    birthYear: '1990',
    ...overrides,
  };
}

/**
 * Static test users for login tests (pre-registered on the site).
 */
export const staticUsers = {
  validUser: {
    email: process.env.TEST_USER_EMAIL || 'testuser@example.com',
    password: process.env.TEST_USER_PASSWORD || 'Test@123456',
    name: process.env.TEST_USER_NAME || 'Test User',
  },
  invalidUser: {
    email: 'invalid@example.com',
    password: 'wrongpassword',
  },
};

/**
 * Product test data for cart/checkout flows.
 */
export const products = {
  blueTop: { id: 1, name: 'Blue Top', quantity: 1 },
  menTshirt: { id: 2, name: 'Men Tshirt', quantity: 2 },
  sleevelessDress: { id: 3, name: 'Sleeveless Dress', quantity: 1 },
};

/**
 * Payment data for checkout.
 */
export const paymentData = {
  cardName: 'Test User',
  cardNumber: '4111111111111111',
  cvc: '123',
  expiryMonth: '12',
  expiryYear: '2025',
};
