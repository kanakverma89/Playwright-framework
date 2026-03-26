/**
 * User API Tests.
 * Tags: @api @regression
 */

import { test, expect } from '../../fixtures/baseFixtures';
import { UserApi } from '../../api/userApi';
import { staticUsers } from '../../config/testData';
import { z } from 'zod';

// Zod schema for response validation
const ProductSchema = z.object({
  id: z.number(),
  name: z.string(),
  price: z.string(),
  brand: z.string(),
});

const ProductsResponseSchema = z.object({
  responseCode: z.number(),
  products: z.array(ProductSchema),
});

const UserDetailSchema = z.object({
  responseCode: z.number(),
  user: z.object({
    id: z.number(),
    name: z.string(),
    email: z.string(),
  }).optional(),
  message: z.string().optional(),
});

test.describe('User & Products API', () => {
  test('@regression - GET /getUserDetailByEmail - should return user details', async ({ apiClient }) => {
    const api = new UserApi(apiClient);
    const result = await api.getUserByEmail(staticUsers.validUser.email);

    // Schema validation with Zod
    const parsed = UserDetailSchema.safeParse(result);
    expect(parsed.success).toBeTruthy();
    expect(result.responseCode).toBe(200);
    expect(result.user?.email).toBe(staticUsers.validUser.email);
  });

  test('@regression - GET /getUserDetailByEmail - should return 404 for unknown user', async ({ apiClient }) => {
    const api = new UserApi(apiClient);
    const result = await api.getUserByEmail('nonexistent_xyz_9999@test.com');

    expect(result.responseCode).toBe(404);
  });

  test('@smoke - GET /productsList - should return list of products', async ({ apiClient }) => {
    const api = new UserApi(apiClient);
    const result = await api.getProducts();

    // Schema validation
    const parsed = ProductsResponseSchema.safeParse(result);
    expect(parsed.success).toBeTruthy();
    expect(result.responseCode).toBe(200);
    expect(result.products.length).toBeGreaterThan(0);
    expect(result.products[0]).toHaveProperty('id');
    expect(result.products[0]).toHaveProperty('name');
    expect(result.products[0]).toHaveProperty('price');
  });

  test('@regression - POST /searchProduct - should return matching products', async ({ apiClient }) => {
    const api = new UserApi(apiClient);
    const result = await api.searchProduct('top');

    expect(result.responseCode).toBe(200);
    expect(result.products.length).toBeGreaterThan(0);

    // Every result should contain 'top' in name (case insensitive)
    result.products.forEach(product => {
      expect(product.name.toLowerCase()).toContain('top');
    });
  });
});
