# API Documentation

Base URL: `http://localhost:3000`

Interactive documentation available at: `http://localhost:3000/docs`

## Authentication

Currently, the API does not require authentication. Rate limiting is applied per `userId` if provided.

---

## Endpoints

### Health Check

Check if the API is running.

```
GET /health
```

#### Response

```json
{
  "status": "ok",
  "timestamp": "2024-12-25T12:00:00.000Z",
  "uptime": 3600.5
}
```

| Field       | Type   | Description              |
| ----------- | ------ | ------------------------ |
| `status`    | string | Always "ok" if healthy   |
| `timestamp` | string | ISO 8601 timestamp       |
| `uptime`    | number | Server uptime in seconds |

---

### Generate Email (Full)

Generate a complete email with HTML, plain text, and metadata.

```
POST /email/generate
```

#### Request Body

```json
{
  "task": "Create a welcome email for user John who just signed up",
  "tenantId": "tenant_abc123",
  "userId": "user_xyz789",
  "locale": "en-US",
  "branding": {
    "brandName": "Creafly Corp",
    "primaryColor": "#4CAF50",
    "secondaryColor": "#2196F3",
    "font": "Arial, sans-serif",
    "logoUrl": "https://example.com/logo.png"
  },
  "useCache": true
}
```

| Field                     | Type    | Required | Description                                                                                  |
| ------------------------- | ------- | -------- | -------------------------------------------------------------------------------------------- |
| `task`                    | string  | Yes      | Natural language description of the email to generate                                        |
| `tenantId`                | string  | Yes      | Tenant identifier from external service                                                      |
| `userId`                  | string  | No       | User ID for rate limiting and caching                                                        |
| `locale`                  | string  | No       | Locale for response messages and agent output. Supported: `en-US`, `ru-RU`. Default: `en-US` |
| `branding`                | object  | No       | Tenant branding configuration                                                                |
| `branding.brandName`      | string  | No       | Brand/company name                                                                           |
| `branding.primaryColor`   | string  | No       | Primary color (hex)                                                                          |
| `branding.secondaryColor` | string  | No       | Secondary color (hex)                                                                        |
| `branding.font`           | string  | No       | Font family                                                                                  |
| `branding.logoUrl`        | string  | No       | Logo image URL                                                                               |
| `useCache`                | boolean | No       | Whether to use cached results (default: true)                                                |

#### Response (200 OK)

```json
{
  "ok": true,
  "template": "welcome",
  "subject": "Welcome to Creafly Corp, John!",
  "html": "<!DOCTYPE html>...",
  "plainText": "Welcome to Creafly Corp, John!\n\n...",
  "metadata": {
    "renderedAt": "2024-12-25T12:00:00.000Z",
    "size": 4523,
    "blockCount": 5
  }
}
```

| Field                 | Type    | Description                          |
| --------------------- | ------- | ------------------------------------ |
| `ok`                  | boolean | Success indicator                    |
| `template`            | string  | Template type used                   |
| `subject`             | string  | Email subject line                   |
| `html`                | string  | Rendered HTML email                  |
| `plainText`           | string  | Plain text version                   |
| `metadata.renderedAt` | string  | Render timestamp                     |
| `metadata.size`       | number  | HTML size in bytes                   |
| `metadata.blockCount` | number  | Number of blocks (media_digest only) |

#### Error Response (400/500)

```json
{
  "ok": false,
  "error": "Missing or invalid 'task' field"
}
```

---

### Generate Email Preview (JSON)

Generate an email and return JSON with HTML preview.

```
POST /email/preview
```

#### Request Body

Same as `/email/generate`

#### Response (200 OK)

```json
{
  "ok": true,
  "template": "welcome",
  "subject": "Welcome to Creafly Corp!",
  "html": "<!DOCTYPE html>..."
}
```

---

### Generate Visual Preview (HTML)

Generate an email and return an HTML page for viewing in browser.

```
POST /email/preview/visual
```

#### Request Body

Same as `/email/generate`

#### Response (200 OK)

Returns HTML content with `Content-Type: text/html; charset=utf-8`

The HTML includes:

- Rendered email in an iframe
- Device viewport toggles (desktop, tablet, mobile)
- Email metadata panel

---

### Generate Email JSON

Get the raw agent output JSON without HTML rendering.

```
POST /email/json
```

#### Request Body

Same as `/email/generate`

#### Response (200 OK)

```json
{
  "ok": true,
  "output": {
    "template": "welcome",
    "subject": "Welcome to Creafly Corp!",
    "props": {
      "username": "John",
      "actionUrl": "https://example.com/start"
    }
  }
}
```

---

### Get Usage Statistics

Get rate limiting and usage statistics for a user.

```
GET /stats/:userId
```

#### Path Parameters

| Parameter | Type   | Description     |
| --------- | ------ | --------------- |
| `userId`  | string | User identifier |

#### Response (200 OK)

```json
{
  "userId": "user_xyz789",
  "rateLimiting": {
    "rateLimit": {
      "allowed": true,
      "remaining": 58,
      "resetAt": 1703505600000,
      "retryAfterMs": null
    },
    "quota": {
      "dailyRemaining": 995,
      "monthlyRemaining": 29985,
      "dailyUsed": 5,
      "monthlyUsed": 15
    }
  },
  "cache": {
    "size": 42,
    "maxSize": 500,
    "ttlMs": 600000
  },
  "monitoring": {
    "metrics": {},
    "alerts": [],
    "uptime": 3600000,
    "startTime": 1703502000000
  }
}
```

---

### Prometheus Metrics

Get metrics in Prometheus text format.

```
GET /metrics
```

#### Response (200 OK)

```
# HELP content_agent_requests_total Total number of agent requests
# TYPE content_agent_requests_total counter
content_agent_requests_total{status="success"} 42

# HELP content_agent_request_duration_ms Agent request duration in milliseconds
# TYPE content_agent_request_duration_ms histogram
content_agent_request_duration_ms_bucket{le="100"} 5
content_agent_request_duration_ms_bucket{le="500"} 25
...
```

Available metrics:

- `content_agent_requests_total` - Total requests by status
- `content_agent_request_duration_ms` - Request latency histogram
- `content_agent_errors_total` - Error count by type
- `content_agent_cache_hits_total` - Cache hits
- `content_agent_cache_misses_total` - Cache misses
- `content_agent_rate_limit_exceeded_total` - Rate limit exceeded events

---

## Template Types

### welcome

Simple welcome email for new users.

```json
{
  "template": "welcome",
  "subject": "Welcome!",
  "props": {
    "username": "John",
    "actionUrl": "https://example.com/start"
  }
}
```

### newsletter

Newsletter with multiple articles.

```json
{
  "template": "newsletter",
  "subject": "Weekly Newsletter",
  "props": {
    "preheader": "This week's top stories",
    "articles": [
      {
        "title": "Article Title",
        "summary": "Article summary...",
        "url": "https://example.com/article",
        "imageUrl": "https://example.com/image.jpg"
      }
    ]
  }
}
```

### order_confirmation

Order confirmation email.

```json
{
  "template": "order_confirmation",
  "subject": "Order Confirmed",
  "props": {
    "orderNumber": "ORD-12345",
    "items": [
      {
        "name": "Product Name",
        "quantity": 2,
        "price": 29.99
      }
    ],
    "subtotal": 59.98,
    "shipping": 5.99,
    "total": 65.97
  }
}
```

### password_reset

Password reset email.

```json
{
  "template": "password_reset",
  "subject": "Reset Your Password",
  "props": {
    "resetUrl": "https://example.com/reset?token=abc123",
    "expiresIn": "24 hours"
  }
}
```

### media_digest

Flexible template with custom blocks.

```json
{
  "template": "media_digest",
  "subject": "Your Daily Digest",
  "props": {
    "blocks": [
      {
        "type": "header",
        "props": {
          "logoUrl": "https://example.com/logo.png",
          "title": "Daily Digest"
        }
      },
      {
        "type": "heading",
        "props": {
          "text": "Today's Highlights",
          "level": "h2"
        }
      },
      {
        "type": "text",
        "props": {
          "content": "Here's what happened today..."
        }
      },
      {
        "type": "button",
        "props": {
          "text": "Read More",
          "url": "https://example.com"
        }
      },
      {
        "type": "footer",
        "props": {
          "companyName": "Creafly Corp",
          "unsubscribeUrl": "https://example.com/unsubscribe"
        }
      }
    ]
  }
}
```

Available block types:

- `heading` - Headers (h1-h6)
- `text` - Paragraphs
- `image` - Images
- `button` - CTA buttons
- `divider` - Horizontal lines
- `spacer` - Vertical spacing
- `card` - Content cards
- `list` - Lists (ordered/unordered)
- `social` - Social media links
- `header` - Email header
- `footer` - Email footer
- `conditional` - Conditional rendering

---

## Rate Limiting

Default limits:

- **Rate limit**: 60 requests per minute per user
- **Daily quota**: 1,000 requests per day per user
- **Monthly quota**: 30,000 requests per month per user

When limits are exceeded, the API returns:

```json
{
  "ok": false,
  "error": "Rate limit exceeded. Please try again later."
}
```

---

## Error Codes

| Status | Description                          |
| ------ | ------------------------------------ |
| 200    | Success                              |
| 400    | Bad request (missing/invalid fields) |
| 404    | Resource not found                   |
| 429    | Rate limit exceeded                  |
| 500    | Internal server error                |

All error responses follow the format:

```json
{
  "ok": false,
  "error": "Error description"
}
```
