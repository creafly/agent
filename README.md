# Content Agent

[![CI/CD](https://github.com/creafly/agent/actions/workflows/ci.yml/badge.svg)](https://github.com/creafly/agent/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/creafly/agent?display_name=tag&sort=semver)](https://github.com/creafly/agent/releases)
[![License](https://img.shields.io/github/license/creafly/agent)](LICENSE)
[![Issues](https://img.shields.io/github/issues/creafly/agent)](https://github.com/creafly/agent/issues)
[![Pull Requests](https://img.shields.io/github/issues-pr/creafly/agent)](https://github.com/creafly/agent/pulls)

AI-powered email template generation microservice using LangChain agents and React Email.

## Overview

Content Agent is a stateless microservice that generates professional email templates using AI. It accepts natural language task descriptions and produces fully rendered HTML emails with plain text alternatives.

### Key Features

- **AI-Powered Generation**: Uses LangChain agents with OpenAI models to generate email content
- **Multiple Templates**: Welcome, Newsletter, Order Confirmation, Password Reset, Media Digest
- **Flexible Block System**: Media Digest template supports custom blocks for rich content
- **Tenant Branding**: Apply custom branding (colors, logo, fonts) per tenant
- **Localization (i18n)**: Support for multiple languages (en-US, ru-RU)
- **Rate Limiting & Caching**: Built-in rate limiting and response caching
- **Prometheus Metrics**: Full observability with Prometheus integration
- **Loki Integration**: Centralized logging with Grafana Loki
- **Docker Ready**: Multi-stage Dockerfile and Docker Compose setup

## Quick Start

### Prerequisites

- Node.js 22+
- pnpm
- PostgreSQL 16+
- OpenAI API key (or compatible LLM endpoint)

### Installation

```bash
# Clone and install dependencies
pnpm install

# Copy environment file
cp .env.example .env

# Configure your LLM API key in .env
# LLM_API_KEY=your-api-key

# Generate Prisma client
pnpm prisma generate

# Run database migrations
pnpm prisma migrate deploy

# Start the server
pnpm start:api
```

### Using Docker Compose

```bash
cd compose

# Create .env file with your API keys
cp ../.env.example .env

# Start all services
docker compose up -d
```

Services:

- **API**: http://localhost:3000
- **Swagger UI**: http://localhost:3000/docs
- **Prometheus**: http://localhost:9090
- **Grafana**: http://localhost:3001

## API Usage

### Generate Email

```bash
curl -X POST http://localhost:3000/email/generate \
  -H "Content-Type: application/json" \
  -d '{
    "task": "Create a welcome email for user John who just signed up for our fitness app",
    "tenantId": "tenant_abc123",
    "userId": "user_xyz789",
    "locale": "en-US",
    "branding": {
      "brandName": "Creafly",
      "primaryColor": "#4CAF50",
      "logoUrl": "https://example.com/logo.png"
    }
  }'
```

### Response

```json
{
  "ok": true,
  "template": "welcome",
  "subject": "Welcome to Creafly, John!",
  "html": "<!DOCTYPE html>...",
  "plainText": "Welcome to Creafly...",
  "metadata": {
    "renderedAt": "2024-12-25T12:00:00.000Z",
    "size": 4523
  }
}
```

See [API Documentation](docs/API.md) for complete endpoint reference.

## Available Templates

| Template             | Description                   | Key Props                         |
| -------------------- | ----------------------------- | --------------------------------- |
| `welcome`            | Welcome email for new users   | `username`, `actionUrl`           |
| `newsletter`         | Newsletter with articles      | `articles[]`, `preheader`         |
| `order_confirmation` | Order confirmation            | `orderNumber`, `items[]`, `total` |
| `password_reset`     | Password reset link           | `resetUrl`, `expiresIn`           |
| `media_digest`       | Flexible block-based template | `blocks[]`                        |

### Media Digest Blocks

The `media_digest` template supports these block types:

- `heading` - Section headers (h1-h6)
- `text` - Paragraphs with optional bold/italic
- `image` - Images with optional caption
- `button` - Call-to-action buttons
- `divider` - Horizontal separators
- `spacer` - Vertical spacing
- `card` - Content cards with title, body, image
- `list` - Ordered/unordered lists
- `social` - Social media links
- `header` - Email header with logo
- `footer` - Email footer with links
- `conditional` - Conditional rendering based on data

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        API Layer                             │
│  (Fastify + Swagger + Rate Limiting)                        │
├─────────────────────────────────────────────────────────────┤
│                     Agent Layer                              │
│  ┌─────────────────┐    ┌──────────────────────────────┐   │
│  │ Supervisor Agent│───▶│ Email Generator Subagent     │   │
│  │ (middleware)    │    │ (tools: listTemplates,       │   │
│  └─────────────────┘    │  describeBlocks)             │   │
│                         └──────────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│                    Renderer Layer                            │
│  (React Email Components → HTML/Plain Text)                 │
├─────────────────────────────────────────────────────────────┤
│                  Infrastructure Layer                        │
│  (PostgreSQL, Prometheus, Loki, Cache, Rate Limiter)        │
└─────────────────────────────────────────────────────────────┘
```

### Middleware Stack

1. **Content Filter** - Blocks inappropriate/harmful content
2. **Prompt Injection Detection** - Prevents manipulation attempts
3. **PII Redaction** - Redacts emails in user input
4. **Summarization** - Compresses long conversations
5. **Tool Call Limit** - Prevents runaway loops

## Configuration

### Environment Variables

| Variable          | Description                          | Default   |
| ----------------- | ------------------------------------ | --------- |
| `LLM_API_KEY`     | OpenAI API key                       | -         |
| `LLM_BASE_URL`    | Custom LLM endpoint                  | -         |
| `LLM_MODEL_NAME`  | Model to use                         | `gpt-4.1` |
| `LLM_TEMPERATURE` | Generation temperature               | `0`       |
| `DATABASE_URL`    | PostgreSQL connection string         | -         |
| `API_PORT`        | Server port                          | `3000`    |
| `LOKI_ENABLED`    | Enable Loki logging                  | `false`   |
| `LOKI_URL`        | Loki push API URL                    | `http://localhost:3100` |
| `LOG_LEVEL`       | Log level (debug, info, warn, error) | `info`    |

See `.env.example` for complete list.

## Development

```bash
# Run tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Type check
npx tsc --noEmit

# Start development server
pnpm start:api

# Preview email templates (react-email)
pnpm email:dev
```

## Monitoring

### Prometheus Metrics

Available at `GET /metrics`:

- `content_agent_requests_total` - Total requests by status
- `content_agent_request_duration_ms` - Request latency histogram
- `content_agent_errors_total` - Error count by type
- `content_agent_cache_hits_total` - Cache hit count
- `content_agent_cache_misses_total` - Cache miss count
- `content_agent_rate_limit_exceeded_total` - Rate limit exceeded count

### Health Check

```bash
curl http://localhost:3000/health
```

```json
{
  "status": "ok",
  "timestamp": "2024-12-25T12:00:00.000Z",
  "uptime": 3600.5
}
```

## License

MIT
