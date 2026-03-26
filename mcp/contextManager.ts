/**
 * MCP Context Manager
 *
 * Manages test execution context — a persistent, structured store of:
 * - Test run history
 * - Failure patterns
 * - Selector heal mappings
 * - Agent decisions
 *
 * This enables the MCP agent to make context-aware decisions across test runs.
 */

import * as path from 'path';
import { readJsonFile, writeJsonFile } from '../utils/helpers';
import { logger } from '../utils/logger';

export interface TestContext {
  runId: string;
  startedAt: string;
  environment: string;
  tests: TestExecutionRecord[];
  metadata: Record<string, unknown>;
}

export interface TestExecutionRecord {
  testName: string;
  status: 'passed' | 'failed' | 'flaky' | 'skipped';
  duration: number;
  retryCount: number;
  failureReason?: string;
  healedLocators?: string[];
  executedAt: string;
}

export class ContextManager {
  private contextFile: string;
  private currentContext: TestContext;

  constructor(runId: string) {
    this.contextFile = path.join(process.cwd(), '.mcp', 'context', `${runId}.json`);

    // Load existing context or create fresh one
    this.currentContext = readJsonFile<TestContext>(this.contextFile) || {
      runId,
      startedAt: new Date().toISOString(),
      environment: process.env.TEST_ENV || 'qa',
      tests: [],
      metadata: {},
    };
  }

  /**
   * Record the result of a test execution.
   */
  recordTestResult(record: TestExecutionRecord): void {
    this.currentContext.tests.push(record);
    this.persist();
    logger.debug(`MCP: Recorded test result for "${record.testName}" (${record.status})`);
  }

  /**
   * Update metadata (e.g., agent decisions, suite configuration).
   */
  setMetadata(key: string, value: unknown): void {
    this.currentContext.metadata[key] = value;
    this.persist();
  }

  /**
   * Get current context snapshot.
   */
  getContext(): TestContext {
    return { ...this.currentContext };
  }

  /**
   * Get failed tests from the current run.
   */
  getFailedTests(): TestExecutionRecord[] {
    return this.currentContext.tests.filter(t => t.status === 'failed');
  }

  /**
   * Get tests that were retried (potential flakiness signal).
   */
  getFlakyTests(): TestExecutionRecord[] {
    return this.currentContext.tests.filter(t => t.retryCount > 0 && t.status === 'passed');
  }

  /**
   * Get summary statistics for the current run.
   */
  getSummary(): { passed: number; failed: number; flaky: number; total: number } {
    const tests = this.currentContext.tests;
    return {
      total: tests.length,
      passed: tests.filter(t => t.status === 'passed').length,
      failed: tests.filter(t => t.status === 'failed').length,
      flaky: this.getFlakyTests().length,
    };
  }

  /**
   * Load historical contexts for cross-run analysis.
   */
  loadHistoricalContexts(limit = 10): TestContext[] {
    const contextDir = path.join(process.cwd(), '.mcp', 'context');
    try {
      const files = require('fs').readdirSync(contextDir)
        .filter((f: string) => f.endsWith('.json'))
        .slice(-limit);

      return files
        .map((f: string) => readJsonFile<TestContext>(path.join(contextDir, f)))
        .filter(Boolean) as TestContext[];
    } catch {
      return [];
    }
  }

  private persist(): void {
    writeJsonFile(this.contextFile, this.currentContext);
  }
}
