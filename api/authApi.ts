/**
 * Auth API service — wraps authentication endpoints.
 */

import { ApiClient } from './apiClient';
import { Endpoints } from './endpoints';
import { logger } from '../utils/logger';

export interface LoginResponse {
  responseCode: number;
  message: string;
}

export interface RegisterUserPayload {
  name: string;
  email: string;
  password: string;
  title: string;
  birth_date: string;
  birth_month: string;
  birth_year: string;
  firstname: string;
  lastname: string;
  company: string;
  address1: string;
  address2: string;
  country: string;
  zipcode: string;
  state: string;
  city: string;
  mobile_number: string;
}

export class AuthApi {
  constructor(private client: ApiClient) {}

  /**
   * Verify user login credentials.
   * POST /api/verifyLogin
   */
  async login(email: string, password: string): Promise<LoginResponse> {
    logger.info(`API login for: ${email}`);
    const response = await this.client.post<LoginResponse>(Endpoints.LOGIN, { email, password });
    return response.data;
  }

  /**
   * Create a new user account.
   * POST /api/createAccount
   */
  async register(payload: RegisterUserPayload): Promise<{ responseCode: number; message: string }> {
    logger.info(`API register user: ${payload.email}`);
    const response = await this.client.post(Endpoints.REGISTER, payload as unknown as Record<string, unknown>);
    return response.data as { responseCode: number; message: string };
  }

  /**
   * Delete a user account.
   * DELETE /api/deleteAccount
   */
  async deleteAccount(email: string, password: string): Promise<{ responseCode: number; message: string }> {
    logger.info(`API delete account for: ${email}`);
    const response = await this.client.delete(Endpoints.DELETE_ACCOUNT, { email, password });
    return response.data as { responseCode: number; message: string };
  }
}
