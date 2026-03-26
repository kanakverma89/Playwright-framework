/**
 * AI-Powered Locator Healer
 *
 * Flow:
 * 1. A locator fails (element not found)
 * 2. captureDomSnapshot() grabs the full HTML
 * 3. findSimilarElements() does heuristic DOM scan for candidates
 * 4. If AI is enabled: sends DOM context + description to LLM → gets ranked CSS selectors
 * 5. Validates each suggested selector on the live page
 * 6. Returns the first working selector (or null if none found)
 * 7. Persists healed mapping so future tests can reuse it without calling AI
 */

import { Page } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';
import { logger } from '../utils/logger';
import { LLMClient } from './llmClient';
import { writeJsonFile, readJsonFile } from '../utils/helpers';

// ── Inlined DOM utilities ─────────────────────────────────────────────────────
// Defined inline to avoid esbuild cross-module export resolution issues.

async function captureDomSnapshot(page: Page): Promise<string> {
  return page.evaluate(() => document.documentElement.outerHTML);
}

async function findSimilarElements(
  page: Page,
  originalSelector: string,
  context?: string
): Promise<string[]> {
  return page.evaluate(
    ({ selector, ctx }) => {
      const candidates: string[] = [];

      // Strategy A: data-qa fuzzy prefix match
      const dataQaMatch = selector.match(/data-qa[=*^$|~]*["']([^"']+)["']/);
      if (dataQaMatch) {
        const target = dataQaMatch[1];
        document.querySelectorAll('[data-qa]').forEach((el) => {
          const qa = el.getAttribute('data-qa') || '';
          let matchLen = 0;
          for (let i = 0; i < Math.min(target.length, qa.length); i++) {
            if (target[i] === qa[i]) matchLen++;
            else break;
          }
          if (matchLen >= 4 && qa !== target) {
            candidates.push(`${el.tagName.toLowerCase()}[data-qa="${qa}"]`);
          }
        });
      }

      // Strategy B: token search
      const tokenMatch = selector.match(/[a-zA-Z0-9_-]+/g) || [];
      tokenMatch.forEach((token) => {
        if (token.length <= 3 || ['input', 'button', 'form', 'data'].includes(token)) return;
        document.querySelectorAll(`[data-qa*="${token}"], [id*="${token}"], [name*="${token}"]`)
          .forEach((el) => {
            const tag = el.tagName.toLowerCase();
            const qa = el.getAttribute('data-qa');
            const id = el.id;
            if (qa) candidates.push(`${tag}[data-qa="${qa}"]`);
            else if (id) candidates.push(`${tag}#${id}`);
          });
      });

      // Strategy C: context label search
      if (ctx) {
        document.querySelectorAll('input, button, a, textarea, select').forEach((el) => {
          const label = [
            el.getAttribute('aria-label'),
            el.getAttribute('placeholder'),
            el.getAttribute('name'),
            el.getAttribute('data-qa'),
          ].filter(Boolean).join(' ').toLowerCase();
          if (label.includes(ctx.toLowerCase())) {
            const tag = el.tagName.toLowerCase();
            const qa = el.getAttribute('data-qa');
            const id = el.id;
            if (qa) candidates.push(`${tag}[data-qa="${qa}"]`);
            else if (id) candidates.push(`${tag}#${id}`);
          }
        });
      }

      return [...new Set(candidates)].slice(0, 10);
    },
    { selector: originalSelector, ctx: context }
  );
}
// ─────────────────────────────────────────────────────────────────────────────

interface HealedLocatorMap {
  [originalSelector: string]: {
    healedSelector: string;
    healedAt: string;
    confidence: number;
  };
}

export class LocatorHealer {
  private page: Page;
  private llmClient: LLMClient;
  private cacheFile: string;
  private cache: HealedLocatorMap;

  constructor(page: Page) {
    this.page = page;
    this.llmClient = new LLMClient();
    this.cacheFile = path.join(process.cwd(), '.ai-cache', 'healed-locators.json');
    this.cache = readJsonFile<HealedLocatorMap>(this.cacheFile) || {};
  }

  /**
   * Main healing entry point.
   * Returns healed selector string, or null if healing failed.
   */
  async heal(originalSelector: string, elementDescription?: string): Promise<string | null> {
    logger.info(`🔧 Attempting to heal locator: "${originalSelector}"`);

    // Check cache first — avoid redundant AI calls
    if (this.cache[originalSelector]) {
      const cached = this.cache[originalSelector];
      logger.info(`✅ Using cached healed locator: "${cached.healedSelector}" (confidence: ${cached.confidence})`);

      // Validate cached selector is still valid
      const isValid = await this.validateSelector(cached.healedSelector);
      if (isValid) return cached.healedSelector;

      logger.warn(`⚠️ Cached selector "${cached.healedSelector}" is no longer valid. Re-healing...`);
    }

    // Step 1: Capture DOM snapshot
    const domSnapshot = await captureDomSnapshot(this.page);

    // Step 2: Heuristic scan for similar elements
    const candidates = await findSimilarElements(this.page, originalSelector, elementDescription);
    logger.debug(`Found ${candidates.length} heuristic candidates`);

    // Step 3: Validate heuristic candidates first (cheaper than AI)
    for (const candidate of candidates) {
      if (await this.validateSelector(candidate)) {
        logger.info(`✅ Heuristic healing succeeded with: "${candidate}"`);
        this.persistHeal(originalSelector, candidate, 0.7);
        return candidate;
      }
    }

    // Step 4: Escalate to LLM if heuristics fail
    // Supports both OpenAI (OPENAI_API_KEY) and local Ollama (OLLAMA_BASE_URL)
    const llmAvailable = process.env.OPENAI_API_KEY || process.env.OLLAMA_BASE_URL;
    if (process.env.AI_ENABLED === 'true' && llmAvailable) {
      logger.info('🤖 Escalating to LLM for selector suggestion...');
      const suggestions = await this.llmClient.suggestSelectors(
        originalSelector,
        domSnapshot.substring(0, 4000), // Keep small for fast local LLM inference
        elementDescription
      );

      for (const suggestion of suggestions) {
        if (await this.validateSelector(suggestion)) {
          logger.info(`✅ AI healing succeeded with: "${suggestion}"`);
          this.persistHeal(originalSelector, suggestion, 0.9);
          return suggestion;
        }
      }
    }

    logger.error(`❌ Locator healing failed for: "${originalSelector}"`);
    return null;
  }

  /**
   * Validates that a selector finds at least one visible element.
   */
  private async validateSelector(selector: string): Promise<boolean> {
    try {
      const count = await this.page.locator(selector).count();
      if (count === 0) return false;
      await this.page.locator(selector).first().waitFor({ state: 'visible', timeout: 2000 });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Saves a healed locator mapping to disk cache.
   */
  private persistHeal(original: string, healed: string, confidence: number): void {
    this.cache[original] = {
      healedSelector: healed,
      healedAt: new Date().toISOString(),
      confidence,
    };
    writeJsonFile(this.cacheFile, this.cache);
    logger.debug(`Persisted healed locator to cache`);
  }
}