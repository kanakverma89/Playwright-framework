# AutomationExercise Playwright Framework

Production-grade Playwright + TypeScript + AI Self-Healing + MCP Agent

## Quick Start

```bash
npm install
npx playwright install
cp .env.qa .env.local  # add your credentials
npm test
```

## Run by environment
```bash
npm run test:qa
npm run test:staging
```

## Run by tag
```bash
npm run test:smoke
npm run test:regression
```

## Docker
```bash
docker-compose up
```

## AI Self-Healing
Set `AI_ENABLED=true` and `OPENAI_API_KEY` in your .env file.

## Local LLM (Ollama)
```bash
docker-compose --profile ai-local up ollama
ollama pull llama3
export OLLAMA_BASE_URL=http://localhost:11434
```

## Architecture

### Page Objects
- **BasePage**: Foundation class with shared utilities
  - Navigate, wait, click, fill with AI healing fallback
  - Screenshot capture, DOM utilities
  - Structured error handling

- **HomePage**: Home page navigation
- **LoginPage**: Login and registration flows
- **ProductsPage**: Product browsing and search
- **CartPage**: Shopping cart management
- **CheckoutPage**: Checkout and payment

### Fixtures
Custom test fixtures provide:
- Pre-instantiated page objects
- API client with request/response normalization
- MCP agent for intelligent test orchestration
- Pre-authenticated page for logged-in tests

### API Layer
- **ApiClient**: Playwright APIRequestContext wrapper
  - Consistent request/response handling
  - Error normalization
  - Structured logging

- **AuthApi**: Authentication endpoints
- **UserApi**: User and product endpoints

### AI & MCP Integration
- **LocatorHealer**: Auto-fixes broken selectors
  - Heuristic DOM scanning
  - LLM-powered suggestions (OpenAI or Ollama)
  - Persistent cache to avoid redundant AI calls

- **LLMClient**: Abstraction over OpenAI/Ollama
  - Supports both cloud (OpenAI) and local (Ollama)
  - Configurable via environment variables

- **TestAnalyzer**: Analyzes failures and patterns
  - Classifies failure types
  - Detects flaky tests
  - Generates fix recommendations

- **MCPAgent**: Intelligent test orchestration
  - Maintains test context across runs
  - Generates post-run reports
  - Prioritizes failed tests for re-run

### Test Data
- **generateUser()**: Factory function for realistic test data using Faker
- **staticUsers**: Pre-registered users for login tests
- **products**: Product fixtures for cart/checkout tests
- **paymentData**: Payment info for checkout tests

## Configuration

### Environment Variables

`.env.qa` / `.env.staging` / `.env.prod`:
```bash
TEST_ENV=qa
BASE_URL=https://automationexercise.com
API_BASE_URL=https://automationexercise.com/api
TEST_USER_EMAIL=your_email@example.com
TEST_USER_PASSWORD=your_password
TEST_USER_NAME=Your Name
AI_ENABLED=true
OPENAI_API_KEY=sk-...
MCP_ENABLED=true
LOG_LEVEL=debug
```

### Playwright Config

`playwright.config.ts`:
- Multi-browser testing (Chromium, Firefox, WebKit, Mobile)
- Environment-specific base URLs
- Global setup/teardown for health checks
- Screenshot & video on failure
- HTML + JSON reporting

## Running Tests

```bash
# All tests
npm test

# By environment
npm run test:qa
npm run test:staging

# By tag
npm run test:smoke
npm run test:regression

# Headed (interactive)
npm run test:headed

# Debug mode
npm run test:debug

# Specific file
npx playwright test tests/ui/login.spec.ts

# With grep filter
npx playwright test --grep "@smoke"
```

## Reports

```bash
# View HTML report
npm run report

# Generate Allure report (if configured)
npm run allure:generate
npm run allure:open
```

## Key Features

### Resilience
- Exponential backoff retry logic
- AI-powered selector healing on failures
- Health checks before test suite
- Graceful error handling throughout

### AI Self-Healing
- Auto-detects broken selectors
- Suggests alternatives via LLM
- Caches healed selectors
- Falls back to manual healing if AI disabled

### Smart Test Orchestration
- Maintains execution context across runs
- Detects and flags flaky tests
- Prioritizes failures for investigation
- Generates actionable recommendations

### Structured Logging
- Winston-based logging with log levels
- Separate error and combined logs
- Timestamped, structured output
- Colored console output for development

### Validation
- Zod schemas for API responses
- Type-safe test data generation
- Strict TypeScript configuration

## Project Structure

```
playwright-framework/
├── config/               # Configuration
│   ├── environments.ts  # Environment setup
│   ├── testData.ts      # Test data factories
│   ├── globalSetup.ts   # Pre-test setup
│   └── globalTeardown.ts
├── pages/               # Page Objects
│   ├── basePage.ts      # Base class
│   ├── homePage.ts
│   ├── loginPage.ts
│   ├── productsPage.ts
│   ├── cartPage.ts
│   └── checkoutPage.ts
├── fixtures/            # Test Fixtures
│   └── baseFixtures.ts
├── api/                 # API Layer
│   ├── apiClient.ts
│   ├── endpoints.ts
│   ├── authApi.ts
│   └── userApi.ts
├── ai/                  # AI & Self-Healing
│   ├── locatorHealer.ts
│   ├── llmClient.ts
│   └── testAnalyzer.ts
├── mcp/                 # MCP Agent
│   ├── contextManager.ts
│   └── agent.ts
├── utils/               # Utilities
│   ├── logger.ts
│   ├── retryUtils.ts
│   ├── helpers.ts
│   └── domUtils.ts
├── tests/               # Test Suites
│   ├── ui/
│   │   ├── login.spec.ts
│   │   ├── cart.spec.ts
│   │   └── checkout.spec.ts
│   └── api/
│       ├── auth.spec.ts
│       └── user.spec.ts
├── .github/workflows/   # CI/CD
│   └── playwright.yml
├── playwright.config.ts
├── tsconfig.json
├── package.json
├── Dockerfile
├── docker-compose.yml
└── README.md
```

## Best Practices

1. **Use Page Objects**: All UI interactions through page classes
2. **Leverage Fixtures**: Pre-instantiated, reusable components
3. **Test Data**: Use factories for unique, realistic data
4. **Tags**: Organize tests with @smoke, @regression, etc.
5. **Assertions**: Prefer Playwright's built-in assertions
6. **Waits**: Use Playwright's auto-waiting, avoid explicit sleeps
7. **Logging**: Structured logging at key points
8. **Error Handling**: Fail fast with clear messages
9. **AI Healing**: Enable for early dev/staging, disable in prod
10. **CI/CD**: Use GitHub Actions for automated test runs

## Troubleshooting

### Selector Broken?
Enable AI healing — set `AI_ENABLED=true` and provide `OPENAI_API_KEY`.

### Tests Slow?
- Check network conditions (slowdown in .env)
- Reduce parallelism (workers in playwright.config.ts)
- Profile with `--debug`

### Flaky Tests?
- Run with MCP Agent enabled
- Check for race conditions
- Add explicit waits if needed

## Contributing

1. Add new page objects for new pages
2. Use existing fixtures in tests
3. Tag tests appropriately
4. Keep page objects DRY
5. Log key actions for debugging

## License

Proprietary — Internal Use Only
