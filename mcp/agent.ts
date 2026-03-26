/**
 * MCP (Model Context Protocol) Agent
 *
 * The intelligent orchestration layer for test execution.
 *
 * Capabilities:
 * 1. Understand test failures using AI analysis
 * 2. Suggest targeted fixes based on failure patterns
 * 3. Re-run failing tests intelligently (prioritized retry)
 * 4. Maintain test history across runs for trend analysis
 * 5. Detect and flag flaky tests automatically
 * 6. Generate actionable post-run reports
 *
 * Agent Flow:
 * ┌──────────────┐    ┌────────────────┐    ┌──────────────────┐
 * │ Test Failure │───▶│ Context Manager│───▶│  LLM Analysis    │
 * └──────────────┘    └────────────────┘    └──────────────────┘
 *                              │                      │
 *                              ▼                      ▼
 *                     ┌──────────────┐    ┌──────────────────┐
 *                     │ Flaky Detect │    │  Fix Suggestions │
 *                     └──────────────┘    └──────────────────┘
 *                              │
 *                              ▼
 *                     ┌──────────────┐
 *                     │  Re-run Plan │
 *                     └──────────────┘
 */

import { ContextManager, TestExecutionRecord } from './contextManager';
import { TestAnalyzer } from '../ai/testAnalyzer';
import { LLMClient } from '../ai/llmClient';
import { logger } from '../utils/logger';
import { uniqueId, writeJsonFile } from '../utils/helpers';
import * as path from 'path';

export interface AgentRecommendation {
  testName: string;
  issue: string;
  priority: 'high' | 'medium' | 'low';
  suggestion: string;
  actionType: 'rerun' | 'fix-locator' | 'fix-data' | 'investigate' | 'skip';
}

export interface AgentReport {
  runId: string;
  generatedAt: string;
  summary: { passed: number; failed: number; flaky: number; total: number };
  recommendations: AgentRecommendation[];
  flakyTests: string[];
  healthScore: number; // 0-100
}

export class MCPAgent {
  private contextManager: ContextManager;
  private testAnalyzer: TestAnalyzer;
  private llmClient: LLMClient;
  private runId: string;

  constructor() {
    this.runId = uniqueId('run');
    this.contextManager = new ContextManager(this.runId);
    this.testAnalyzer = new TestAnalyzer();
    this.llmClient = new LLMClient();

    logger.info(`🤖 MCP Agent initialized (runId: ${this.runId})`);
  }

  /**
   * Called after each test to update agent context.
   */
  async onTestComplete(
    testName: string,
    status: 'passed' | 'failed' | 'flaky' | 'skipped',
    duration: number,
    retryCount: number,
    failureReason?: string
  ): Promise<void> {
    const record: TestExecutionRecord = {
      testName,
      status,
      duration,
      retryCount,
      failureReason,
      executedAt: new Date().toISOString(),
    };

    this.contextManager.recordTestResult(record);

    if (status === 'failed' && failureReason) {
      await this.testAnalyzer.recordFailure(testName, failureReason);
    }
  }

  /**
   * Generates intelligent recommendations for failed tests.
   */
  async generateRecommendations(): Promise<AgentRecommendation[]> {
    const failedTests = this.contextManager.getFailedTests();
    const recommendations: AgentRecommendation[] = [];

    for (const test of failedTests) {
      const failureType = this.testAnalyzer.classifyFailure(test.failureReason || '');
      let suggestion = 'Investigate test manually';
      let actionType: AgentRecommendation['actionType'] = 'investigate';
      let priority: AgentRecommendation['priority'] = 'medium';

      switch (failureType) {
        case 'locator':
          suggestion = 'Run AI locator healer on this test. The element selector may have changed.';
          actionType = 'fix-locator';
          priority = 'high';
          break;
        case 'timeout':
          suggestion = 'Increase timeout or add explicit wait. Page may be slow under load.';
          actionType = 'rerun';
          priority = 'medium';
          break;
        case 'assertion':
          suggestion = 'Check test data — expected values may have changed. Verify assertions match current UI state.';
          actionType = 'fix-data';
          priority = 'high';
          break;
        case 'network':
          suggestion = 'API or network issue — rerun after verifying the API is reachable.';
          actionType = 'rerun';
          priority = 'high';
          break;
        case 'data':
          suggestion = 'Review test data generation. Values may be null/undefined due to API change.';
          actionType = 'fix-data';
          priority = 'medium';
          break;
      }

      recommendations.push({
        testName: test.testName,
        issue: test.failureReason?.substring(0, 200) || 'Unknown error',
        priority,
        suggestion,
        actionType,
      });
    }

    return recommendations.sort((a, b) =>
      ['high', 'medium', 'low'].indexOf(a.priority) - ['high', 'medium', 'low'].indexOf(b.priority)
    );
  }

  /**
   * Computes a health score (0-100) for the current test run.
   * 100 = all tests passed, 0 = all failed.
   */
  computeHealthScore(): number {
    const summary = this.contextManager.getSummary();
    if (summary.total === 0) return 100;

    const passRate = summary.passed / summary.total;
    const flakyPenalty = (summary.flaky / summary.total) * 0.1;
    return Math.round(Math.max(0, (passRate - flakyPenalty) * 100));
  }

  /**
   * Generate a full post-run agent report.
   */
  async generateReport(): Promise<AgentReport> {
    const summary = this.contextManager.getSummary();
    const recommendations = await this.generateRecommendations();
    const flakyTests = this.contextManager.getFlakyTests().map(t => t.testName);
    const healthScore = this.computeHealthScore();

    const report: AgentReport = {
      runId: this.runId,
      generatedAt: new Date().toISOString(),
      summary,
      recommendations,
      flakyTests,
      healthScore,
    };

    // Persist report
    const reportPath = path.join(process.cwd(), '.mcp', 'reports', `${this.runId}.json`);
    writeJsonFile(reportPath, report);

    logger.info(`📊 MCP Report: Health ${healthScore}/100 | Passed: ${summary.passed} | Failed: ${summary.failed} | Flaky: ${summary.flaky}`);

    if (recommendations.length > 0) {
      logger.info(`💡 Top recommendation: ${recommendations[0].suggestion}`);
    }

    return report;
  }

  /**
   * Flush — called at end of each test via fixture teardown.
   */
  async flush(): Promise<void> {
    // No-op for per-test flush; full report generated at global teardown
  }
}
