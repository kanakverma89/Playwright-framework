/**
 * User API service — wraps user-related endpoints.
 */

import { ApiClient } from './apiClient';
import { Endpoints } from './endpoints';
import { logger } from '../utils/logger';

export interface UserDetailResponse {
  responseCode: number;
  user?: {
    id: number;
    name: string;
    email: string;
    title: string;
    birth_day: string;
    birth_month: string;
    birth_year: string;
    first_name: string;
    last_name: string;
    company: string;
    address1: string;
    address2: string;
    country: string;
    state: string;
    city: string;
    zipcode: string;
  };
  message?: string;
}

export interface Product {
  id: number;
  name: string;
  price: string;
  brand: string;
  category: {
    usertype: { usertype: string };
    category: string;
  };
}

export interface ProductsResponse {
  responseCode: number;
  products: Product[];
}

export class UserApi {
  constructor(private client: ApiClient) {}

  /**
   * Get user details by email.
   * GET /api/getUserDetailByEmail?email=...
   */
  async getUserByEmail(email: string): Promise<UserDetailResponse> {
    logger.info(`Fetching user details for: ${email}`);
    const response = await this.client.get<UserDetailResponse>(
      Endpoints.GET_USER_DETAIL,
      { email }
    );
    return response.data;
  }

  /**
   * Get all products list.
   * GET /api/productsList
   */
  async getProducts(): Promise<ProductsResponse> {
    const response = await this.client.get<ProductsResponse>(Endpoints.PRODUCTS_LIST);
    return response.data;
  }

  /**
   * Search for a product by name.
   * POST /api/searchProduct
   */
  async searchProduct(searchProduct: string): Promise<ProductsResponse> {
    const response = await this.client.post<ProductsResponse>(
      Endpoints.SEARCH_PRODUCT,
      { search_product: searchProduct }
    );
    return response.data;
  }
}
