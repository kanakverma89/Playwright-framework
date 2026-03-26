/**
 * DOM utility functions for element inspection and selector analysis.
 * Used primarily by the AI self-healing module.
 */

import { Page, Locator } from '@playwright/test';

export interface ElementInfo {
  tagName: string;
  id?: string;
  classes: string[];
  attributes: Record<string, string>;
  text?: string;
  placeholder?: string;
  xpath?: string;
  cssSelector?: string;
  ariaLabel?: string;
  dataTestId?: string;
}

/**
 * Extracts rich element metadata from a DOM element.
 * Provides context for AI-based selector generation.
 */
export async function getElementInfo(page: Page, selector: string): Promise<ElementInfo | null> {
  try {
    return await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;

      const attrs: Record<string, string> = {};
      for (const attr of Array.from(el.attributes)) {
        attrs[attr.name] = attr.value;
      }

      return {
        tagName: el.tagName.toLowerCase(),
        id: el.id || undefined,
        classes: Array.from(el.classList),
        attributes: attrs,
        text: el.textContent?.trim().substring(0, 100),
        placeholder: (el as HTMLInputElement).placeholder || undefined,
        ariaLabel: el.getAttribute('aria-label') || undefined,
        dataTestId: el.getAttribute('data-testid') || undefined,
        cssSelector: sel,
      };
    }, selector);
  } catch {
    return null;
  }
}

/**
 * Finds elements in the DOM that are semantically similar to the given description.
 * Returns candidate selectors for AI to evaluate.
 */
export async function findSimilarElements(
  page: Page,
  originalSelector: string,
  context?: string
): Promise<string[]> {
  return page.evaluate(
    ({ selector, ctx }) => {
      const candidates: string[] = [];

      // Try to extract meaningful tokens from the original selector
      const tokenMatch = selector.match(/[a-zA-Z0-9_-]+/g) || [];

      // Search by text content
      if (ctx) {
        const byText = document.querySelectorAll(`*`);
        byText.forEach((el) => {
          if (el.textContent?.toLowerCase().includes(ctx.toLowerCase())) {
            const tag = el.tagName.toLowerCase();
            const id = el.id ? `#${el.id}` : '';
            const cls = el.className ? `.${el.className.split(' ')[0]}` : '';
            if (id) candidates.push(`${tag}${id}`);
            else if (cls) candidates.push(`${tag}${cls}`);
          }
        });
      }

      // Search by attribute fragments from original selector
      tokenMatch.forEach((token) => {
        if (token.length > 3) {
          const byAttr = document.querySelectorAll(`[id*="${token}"], [class*="${token}"], [name*="${token}"]`);
          byAttr.forEach((el) => {
            const tag = el.tagName.toLowerCase();
            const id = el.id ? `#${el.id}` : '';
            if (id) candidates.push(`${tag}${id}`);
          });
        }
      });

      // Return unique candidates (max 10)
      return [...new Set(candidates)].slice(0, 10);
    },
    { selector: originalSelector, ctx: context }
  );
}

/**
 * Checks if a locator is currently visible and stable.
 */
export async function isLocatorHealthy(locator: Locator): Promise<boolean> {
  try {
    await locator.waitFor({ state: 'visible', timeout: 3000 });
    return true;
  } catch {
    return false;
  }
}
