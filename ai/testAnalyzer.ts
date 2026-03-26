/**
 * Test Analyzer — uses AI to analyze test results and identify patterns.
 *
 * Capabilities:
 * - Classify failure types (locator, timing, data, environment)
 * - Detect flaky tests by analyzing historical runs
 * - Generate actionable fix recommendations
 * - Summarize test run health
 */

import * as path from 'path';
import * as fs from 'fs';
import { logger } from '../utils/logger';
import { LLMClient } from './llmClient';
import { readJsonFile, writeJsonFile } from '../utils/helpers';

export type FailureType = 'locator' | 'timeout' | 'assertion' | 'network' | 'data' | 'unknown';

export interface TestFailure {
  testName: string;
  errorMessage: string;
  failureType: FailureType;
  timestamp: string;
  screenshotPath?: string;
  suggestion?: string;
}

export interface TestRunSummary {
  totalTests: number;
  passed: number;
  failed: number;
  flaky: number;
  failuresByType: Record<FailureType, number>;
  recommendations: string[];
}

export class TestAnalyzer {
  private llmClient: LLMClient;
  private historyFile: string;
  private history: TestFailure[];

  constructor() {
    this.llmClient = new LLMClient();
    this.historyFile = path.join(process.cwd(), '.ai-cache', 'test-history.json');
    this.history = readJsonFile<TestFailure[]>(this.historyFile) || [];
  }

  /**
   * Classify a test failure by analyzing its error message.
   */
  classifyFailure(errorMessage: string): FailureType {
    const msg = errorMessage.toLowerCase();

    if (msg.includes('locator') || msg.includes('element') || msg.includes('selector') || msg.includes('not found')) {
      return 'locator';
    }
    if (msg.includes('timeout') || msg.includes('exceeded') || msg.includes('waiting')) {
      return 'timeout';
    }
    if (msg.includes('expect') || msg.includes('assertion') || msg.includes('received')) {
      return 'assertion';
    }
    if (msg.includes('network') || msg.includes('fetch') || msg.includes('api') || msg.includes('status')) {
      return 'network';
    }
    if (msg.includes('data') || msg.includes('undefined') || msg.includes('null')) {
      return 'data';
    }
    return 'unknown';
  }

  /**
   * Record a test failure to history.
   */
  async recordFailure(
    testName: string,
    errorMessage: string,
    screenshotPath?: string
  ): Promise<TestFailure> {
    const failureType = this.classifyFailure(errorMessage);
    let suggestion: string | undefined;

    // Use AI for suggestions if enabled
    if (process.env.AI_ENABLED === 'true') {
      try {
        suggestion = await this.llmClient.analyzeFailure(testName, errorMessage, '');
      } catch {
        // Non-blocking — AI suggestion is a bonus
      }
    }

    const failure: TestFailure = {
      testName,
      errorMessage,
      failureType,
      timestamp: new Date().toISOString(),
      screenshotPath,
      suggestion,
    };

    this.history.push(failure);
    this.persistHistory();

    logger.info(`Recorded failure for "${testName}" (type: ${failureType})`);
    return failure;
  }

  /**
   * Identify tests that appear flaky (fail sometimes, pass sometimes).
   */
  getFlakyTests(): string[] {
    const failureCounts = new Map<string, number>();
    const passCounts = new Map<string, number>();

    for (const entry of this.history) {
      const count = failureCounts.get(entry.testName) || 0;
      failureCounts.set(entry.testName, count + 1);
    }

    // Tests with 1-3 failures are potentially flaky
    const flaky: string[] = [];
    failureCounts.forEach((count, name) => {
      if (count >= 1 && count <= 3) flaky.push(name);
    });

    return flaky;
  }

  /**
   * Generate a health summary for the last N test runs.
   */
  generateRunSummary(recentCount = 50): TestRunSummary {
    const recent = this.history.slice(-recentCount);
    const failuresByType: Record<FailureType, number> = {
      locator: 0, timeout: 0, assertion: 0, network: 0, data: 0, unknown: 0,
    };

    for (const failure of recent) {
      failuresByType[failure.failureType]++;
    }

    const recommendations: string[] = [];
    if (failuresByType.locator > 5) {
      recommendations.push('High locator failures detected — consider running the AI healer on all failing selectors.');
    }
    if (failuresByType.timeout > 5) {
      recommendations.push('High timeout failures — review page load times and increase playwright timeouts or add explicit waits.');
    }
    if (failuresByType.network > 3) {
      recommendations.push('Network failures detected — check API stability or add request retry logic.');
    }

    return {
      totalTests: recent.length,
      passed: 0, // Would be populated from actual test results JSON
      failed: recent.length,
      flaky: this.getFlakyTests().length,
      failuresByType,
      recommendations,
    };
  }

  private persistHistory(): void {
    // Keep last 500 entries to avoid unbounded growth
    const trimmed = this.history.slice(-500);
    writeJsonFile(this.historyFile, trimmed);
  }
}
