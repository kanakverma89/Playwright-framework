/**
 * General utility/helper functions used across the framework.
 */

import { Page } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';

/**
 * Generates a unique timestamp-based identifier.
 */
export function uniqueId(prefix = 'test'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

/**
 * Captures a full page DOM snapshot as HTML string.
 * Used by AI self-healing module.
 */
export async function captureDomSnapshot(page: Page): Promise<string> {
  return page.evaluate(() => document.documentElement.outerHTML);
}

/**
 * Takes a screenshot and saves to disk, returns base64.
 */
export async function captureScreenshot(page: Page, name: string): Promise<Buffer> {
  const screenshotDir = path.join(process.cwd(), 'test-results', 'screenshots');
  fs.mkdirSync(screenshotDir, { recursive: true });

  const screenshotPath = path.join(screenshotDir, `${name}_${Date.now()}.png`);
  const buffer = await page.screenshot({ path: screenshotPath, fullPage: true });
  return buffer;
}

/**
 * Sanitizes a string for use as a filename.
 */
export function sanitizeFilename(input: string): string {
  return input.replace(/[^a-z0-9]/gi, '_').toLowerCase();
}

/**
 * Reads JSON from a file safely.
 */
export function readJsonFile<T>(filePath: string): T | null {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(content) as T;
  } catch {
    return null;
  }
}

/**
 * Writes JSON to a file, creating directories as needed.
 */
export function writeJsonFile(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

/**
 * Pauses execution for a given number of milliseconds.
 * Use sparingly — prefer Playwright's auto-waiting.
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
