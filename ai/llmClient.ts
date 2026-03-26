/**
 * LLM Client — abstraction over OpenAI / Ollama for AI healing.
 *
 * Supports:
 *   - OpenAI GPT-4 (cloud)
 *   - Ollama local LLM (offline/local)
 *
 * Set OPENAI_API_KEY for OpenAI.
 * Set OLLAMA_BASE_URL (default: http://localhost:11434) for local Ollama.
 */

import { logger } from '../utils/logger';

interface LLMConfig {
  provider: 'openai' | 'ollama';
  model: string;
  baseUrl?: string;
  apiKey?: string;
}

export class LLMClient {
  private config: LLMConfig;

  constructor() {
    // Use Ollama if configured, otherwise default to OpenAI
    if (process.env.OLLAMA_BASE_URL) {
      this.config = {
        provider: 'ollama',
        model: process.env.OLLAMA_MODEL || 'llama3',
        baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
      };
    } else {
      this.config = {
        provider: 'openai',
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        apiKey: process.env.OPENAI_API_KEY,
      };
    }

    logger.info(`LLM provider: ${this.config.provider} (${this.config.model})`);
  }

  /**
   * Ask the LLM to suggest CSS selectors for a broken locator.
   *
   * Returns a list of candidate selectors ordered by confidence.
   */
  async suggestSelectors(
    brokenSelector: string,
    domContext: string,
    elementDescription?: string
  ): Promise<string[]> {
    const prompt = this.buildSelectorPrompt(brokenSelector, domContext, elementDescription);

    try {
      const response = await this.callLLM(prompt);
      return this.parseSelectorsFromResponse(response);
    } catch (error) {
      logger.error(`LLM call failed: ${error}`);
      return [];
    }
  }

  /**
   * Ask the LLM to analyze a test failure and suggest fixes.
   */
  async analyzeFailure(
    testName: string,
    errorMessage: string,
    testCode: string
  ): Promise<string> {
    const prompt = `
You are a QA expert analyzing a Playwright test failure.

Test: ${testName}
Error: ${errorMessage}

Test code snippet:
\`\`\`typescript
${testCode.substring(0, 2000)}
\`\`\`

Provide:
1. Root cause analysis
2. Specific fix recommendation
3. Prevention strategy
Keep your response concise and actionable.
    `.trim();

    return this.callLLM(prompt);
  }

  /**
   * Build the prompt for selector suggestion.
   */
  private buildSelectorPrompt(
    brokenSelector: string,
    domContext: string,
    description?: string
  ): string {
    // Extract only input/button/form elements from DOM to keep context tiny for small models
    const relevantDom = domContext
      .split('\n')
      .filter(line =>
        line.includes('input') || line.includes('button') ||
        line.includes('data-qa') || line.includes('data-testid') ||
        line.includes('form') || line.includes('label')
      )
      .slice(0, 30)
      .join('\n');

    return `Task: find a working CSS selector for a broken one.
Broken selector: ${brokenSelector}
${description ? `Element hint: ${description}` : ''}

Relevant HTML:
${relevantDom}

Output MUST be a raw JSON array only. Example: ["input[data-qa=\\"email\\"]","#email","input[name=\\"email\\"]"]
Output the JSON array now:`.trim();
  }

  /**
   * Call the configured LLM provider.
   */
  private async callLLM(prompt: string): Promise<string> {
    if (this.config.provider === 'ollama') {
      return this.callOllama(prompt);
    }
    return this.callOpenAI(prompt);
  }

  /**
   * Call OpenAI API.
   */
  private async callOpenAI(prompt: string): Promise<string> {
    // Dynamic import to avoid issues when openai isn't installed
    const { OpenAI } = await import('openai');
    const client = new OpenAI({ apiKey: this.config.apiKey });

    const response = await client.chat.completions.create({
      model: this.config.model,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 500,
      temperature: 0.2,
    });

    return response.choices[0]?.message?.content || '';
  }

  /**
   * Call Ollama local LLM.
   * Ollama OpenAI-compatible endpoint: POST /api/generate
   *
   * Uses AbortController to enforce a 45s timeout — prevents the Ollama cold-start
   * from eating into the Playwright test timeout (default 60s).
   */
  private async callOllama(prompt: string): Promise<string> {
    const timeoutMs = parseInt(process.env.OLLAMA_TIMEOUT_MS || '45000', 10);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${this.config.baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model: this.config.model,
          prompt,
          stream: false,
          options: {
            temperature: 0.2,
            num_predict: 200,   // limit tokens — selector suggestions are short
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama request failed: ${response.status}`);
      }

      const data = await response.json() as { response: string };
      return data.response;
    } catch (error: unknown) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error(`Ollama timed out after ${timeoutMs}ms — consider using a smaller model (e.g. phi3 or mistral)`);
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Parse CSS selectors from LLM response.
   * Expects a JSON array of strings.
   */
  private parseSelectorsFromResponse(response: string): string[] {
    const raw = response.trim();

    // Strategy 1: whole response is already a valid JSON array
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as string[];
    } catch { /* not clean JSON */ }

    // Strategy 2: greedy match — finds the LARGEST [...] block in the response
    // (small models often wrap the array in explanation text)
    try {
      const match = raw.match(/\[[\s\S]*\]/);
      if (match) return JSON.parse(match[0]) as string[];
    } catch { /* not valid JSON inside brackets */ }

    // Strategy 3: extract quoted strings that look like CSS selectors
    // Handles cases like: Here are selectors: "input[data-qa='email']", "#email"
    const selectorPattern = /["'`]((?:input|button|a|div|span|form|select|textarea)[^"'`]*?)["'`]/g;
    const matches: string[] = [];
    let m: RegExpExecArray | null;
    while ((m = selectorPattern.exec(raw)) !== null) {
      matches.push(m[1]);
    }
    if (matches.length > 0) {
      logger.debug(`Extracted ${matches.length} selectors via pattern matching`);
      return matches.slice(0, 5);
    }

    logger.warn('Could not parse LLM response as JSON array');
    logger.debug(`Raw LLM response: ${raw.substring(0, 300)}`);
    return [];
  }
}