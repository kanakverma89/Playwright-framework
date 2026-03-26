# Multi-stage Dockerfile for Playwright test runner

# ── Stage 1: Build ──────────────────────────────────────────────────────────
FROM node:20-slim AS builder

WORKDIR /app

# Copy package files
COPY package*.json tsconfig.json ./

# Install dependencies
RUN npm ci

# Copy source
COPY . .

# Type check (optional — remove for faster CI)
RUN npm run typecheck || true

# ── Stage 2: Runner ─────────────────────────────────────────────────────────
FROM mcr.microsoft.com/playwright:v1.40.0-focal AS runner

WORKDIR /app

# Copy installed node_modules from builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app .

# Create output directories
RUN mkdir -p playwright-report test-results logs .ai-cache .mcp/context .mcp/reports

# Set environment defaults
ENV TEST_ENV=qa
ENV NODE_ENV=production
ENV CI=true

# Run tests by default
ENTRYPOINT ["npx", "playwright", "test"]
CMD ["--project=chromium"]
