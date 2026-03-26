/**
 * Base API client built on Playwright's APIRequestContext.
 * Handles request/response lifecycle, logging, and error normalization.
 */

import { APIRequestContext, APIResponse } from '@playwright/test';
import { logger } from '../utils/logger';

export interface ApiResponse<T = unknown> {
  status: number;
  data: T;
  headers: Record<string, string>;
  ok: boolean;
}

export class ApiClient {
  private request: APIRequestContext;
  private baseUrl: string;

  constructor(request: APIRequestContext, baseUrl: string) {
    this.request = request;
    this.baseUrl = baseUrl;
  }

  /**
   * Build full URL from path.
   */
  private buildUrl(path: string): string {
    return path.startsWith('http') ? path : `${this.baseUrl}${path}`;
  }

  /**
   * Normalize Playwright APIResponse into our standard format.
   *
   * NOTE: automationexercise.com returns `text/html` content-type even for
   * JSON bodies, so we always attempt JSON.parse first before falling back
   * to raw text. This makes the client resilient to incorrect server headers.
   */
  private async normalizeResponse<T>(response: APIResponse): Promise<ApiResponse<T>> {
    let data: T;
    const rawText = await response.text();

    // Always try JSON parse first — handles servers that send wrong content-type
    try {
      data = JSON.parse(rawText) as T;
    } catch {
      // Not JSON — keep as raw string
      data = rawText as unknown as T;
    }

    logger.debug(`API Response [${response.status()}]: ${JSON.stringify(data).substring(0, 200)}`);

    return {
      status: response.status(),
      data,
      headers: response.headers() as Record<string, string>,
      ok: response.ok(),
    };
  }

  /**
   * HTTP GET request.
   */
  async get<T = unknown>(path: string, params?: Record<string, string>): Promise<ApiResponse<T>> {
    const url = this.buildUrl(path);
    logger.info(`GET ${url}`);

    const response = await this.request.get(url, { params });
    return this.normalizeResponse<T>(response);
  }

  /**
   * HTTP POST request.
   */
  async post<T = unknown>(
    path: string,
    body?: Record<string, unknown> | FormData,
    headers?: Record<string, string>
  ): Promise<ApiResponse<T>> {
    const url = this.buildUrl(path);
    logger.info(`POST ${url}`);

    const options: Parameters<typeof this.request.post>[1] = { headers };

    if (body instanceof FormData) {
      options.multipart = body as unknown as Record<string, unknown>;
    } else {
      options.form = body as Record<string, string>;
    }

    const response = await this.request.post(url, options);
    return this.normalizeResponse<T>(response);
  }

  /**
   * HTTP DELETE request.
   */
  async delete<T = unknown>(path: string, body?: Record<string, unknown>): Promise<ApiResponse<T>> {
    const url = this.buildUrl(path);
    logger.info(`DELETE ${url}`);
    const response = await this.request.delete(url, { form: body as Record<string, string> });
    return this.normalizeResponse<T>(response);
  }
}