/**
 * Environment configuration manager.
 * Supports QA, Staging, and Production environments.
 */

export interface EnvironmentConfig {
  env: string;
  baseUrl: string;
  apiBaseUrl: string;
  credentials: {
    email: string;
    password: string;
    name: string;
  };
  aiEnabled: boolean;
  mcpEnabled: boolean;
  logLevel: string;
}

/**
 * Returns config based on TEST_ENV environment variable.
 */
export function getEnvironmentConfig(): EnvironmentConfig {
  const env = process.env.TEST_ENV || 'qa';

  return {
    env,
    baseUrl: process.env.BASE_URL || 'https://automationexercise.com',
    apiBaseUrl: process.env.API_BASE_URL || 'https://automationexercise.com/api',
    credentials: {
      email: process.env.TEST_USER_EMAIL || 'testuser@example.com',
      password: process.env.TEST_USER_PASSWORD || 'Test@123456',
      name: process.env.TEST_USER_NAME || 'Test User',
    },
    aiEnabled: process.env.AI_ENABLED === 'true',
    mcpEnabled: process.env.MCP_ENABLED === 'true',
    logLevel: process.env.LOG_LEVEL || 'info',
  };
}
