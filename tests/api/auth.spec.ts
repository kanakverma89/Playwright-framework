/**
 * Auth API Tests — covers login and account management endpoints.
 * Tags: @api @smoke @regression
 */

import { test, expect } from '../../fixtures/baseFixtures';
import { AuthApi } from '../../api/authApi';
import { generateUser, staticUsers } from '../../config/testData';

test.describe('Auth API', () => {
  let authApi: AuthApi;

  test.beforeEach(({ apiClient }) => {
    authApi = new AuthApi(apiClient);
  });

  test('@smoke - POST /verifyLogin - should return 200 for valid credentials', async ({ apiClient }) => {
    const api = new AuthApi(apiClient);
    const result = await api.login(
      staticUsers.validUser.email,
      staticUsers.validUser.password
    );

    expect(result.responseCode).toBe(200);
    expect(result.message).toBe('User exists!');
  });

  test('@regression - POST /verifyLogin - should return 404 for invalid credentials', async ({ apiClient }) => {
    const api = new AuthApi(apiClient);
    const result = await api.login('invalid@test.com', 'wrongpassword');

    expect(result.responseCode).toBe(404);
    expect(result.message).toBeDefined();
  });

  test('@regression - POST /createAccount - should create a new user', async ({ apiClient }) => {
    const user = generateUser();
    const api = new AuthApi(apiClient);

    const result = await api.register({
      name: user.name,
      email: user.email,
      password: user.password,
      title: user.title,
      birth_date: user.birthDay,
      birth_month: user.birthMonth,
      birth_year: user.birthYear,
      firstname: user.firstName,
      lastname: user.lastName,
      company: user.company || '',
      address1: user.address,
      address2: user.address2 || '',
      country: user.country,
      zipcode: user.zipcode,
      state: user.state,
      city: user.city,
      mobile_number: user.mobileNumber,
    });

    expect(result.responseCode).toBe(201);
    expect(result.message).toBe('User created!');

    // Cleanup — delete the created account
    const deleteResult = await api.deleteAccount(user.email, user.password);
    expect(deleteResult.responseCode).toBe(200);
  });

  test('@regression - DELETE /deleteAccount - should delete an existing account', async ({ apiClient }) => {
    // Create first, then delete
    const user = generateUser();
    const api = new AuthApi(apiClient);

    await api.register({
      name: user.name,
      email: user.email,
      password: user.password,
      title: user.title,
      birth_date: user.birthDay,
      birth_month: user.birthMonth,
      birth_year: user.birthYear,
      firstname: user.firstName,
      lastname: user.lastName,
      company: '',
      address1: user.address,
      address2: '',
      country: user.country,
      zipcode: user.zipcode,
      state: user.state,
      city: user.city,
      mobile_number: user.mobileNumber,
    });

    const result = await api.deleteAccount(user.email, user.password);
    expect(result.responseCode).toBe(200);
    expect(result.message).toBe('Account deleted!');
  });
});
