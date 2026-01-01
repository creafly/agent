# Email Agent Prompts Examples

This document contains example prompts for generating emails using the Creafly Email API.

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/email/preview` | POST | Generate HTML preview |
| `/email/generate` | POST | Generate HTML + plain text + metadata |
| `/email/json` | POST | Get raw agent JSON output |
| `/health` | GET | Health check |
| `/stats/:userId` | GET | Usage statistics |
| `/docs` | GET | Swagger UI documentation |

---

## Welcome Email Examples

### Basic Welcome

```json
{
  "task": "Generate a welcome email for user John"
}
```

### Welcome with CTA

```json
{
  "task": "Generate a welcome email for user Sarah with actionUrl https://example.com/verify?token=abc123"
}
```

### Welcome with Custom Branding

```json
{
  "task": "Generate a welcome email for Alex. Include a warm greeting, explain they can now access all premium features, and add a button to get started at https://app.example.com/dashboard"
}
```

---

## Media Digest Examples

### Simple Digest

```json
{
  "task": "Generate a media digest email for user Mike with 3 article blocks about technology news"
}
```

### Digest with Images

```json
{
  "task": "Generate a media digest for user Emma with blocks containing: 1) An image block with a hero banner, 2) A text block with introduction, 3) Two card blocks for featured articles about AI and Machine Learning"
}
```

### Weekly Newsletter

```json
{
  "task": "Generate a weekly media digest email for subscriber David. Include a header with logo, a greeting section, 4 article cards with images and descriptions about web development trends, and a footer with unsubscribe link"
}
```

---

## Complex Layout Examples

### Grid Layout

```json
{
  "task": "Generate a media digest with a grid layout containing 6 product cards arranged in 2 columns. Each card should have an image, title, short description, and 'Learn More' button"
}
```

### Flex Layout with Social

```json
{
  "task": "Generate an email with: header section, flex row with 3 feature highlights, divider, text block with call to action, and social media links (Twitter, Facebook, LinkedIn) in the footer"
}
```

### Nested Sections

```json
{
  "task": "Create an email with multiple sections: 1) Hero section with large heading and subtext, 2) Features section with 3 icon+text combinations, 3) Testimonial section with a quote, 4) CTA section with button, 5) Footer with links and unsubscribe"
}
```

---

## Using the API

### cURL Examples

**Generate Preview:**

```bash
curl -X POST http://localhost:3000/email/preview \
  -H "Content-Type: application/json" \
  -d '{"task": "Generate a welcome email for user John", "userId": "user-123"}'
```

**Generate Full Email:**

```bash
curl -X POST http://localhost:3000/email/generate \
  -H "Content-Type: application/json" \
  -d '{"task": "Generate a media digest for user Jane with 3 articles about AI", "userId": "user-123"}'
```

**Get JSON Only:**

```bash
curl -X POST http://localhost:3000/email/json \
  -H "Content-Type: application/json" \
  -d '{"task": "Generate a welcome email for user Bob"}'
```

**Check Health:**

```bash
curl http://localhost:3000/health
```

**Get Usage Stats:**

```bash
curl http://localhost:3000/stats/user-123
```

---

## Response Examples

### Preview Response

```json
{
  "ok": true,
  "template": "welcome",
  "subject": "Welcome to Our Platform!",
  "html": "<!DOCTYPE html>..."
}
```

### Full Generate Response

```json
{
  "ok": true,
  "template": "media_digest",
  "subject": "Your Weekly Digest",
  "html": "<!DOCTYPE html>...",
  "plainText": "Your Weekly Digest\n\n...",
  "preview": {
    "subject": "Your Weekly Digest",
    "previewText": "Check out this week's top articles...",
    "html": "<!DOCTYPE html>...",
    "plainText": "...",
    "metadata": {
      "template": "media_digest",
      "generatedAt": "2025-01-15T10:30:00.000Z",
      "characterCount": 4521
    }
  }
}
```

---

## Available Blocks

| Block Type | Description |
|------------|-------------|
| `text` | Plain text with optional styling |
| `heading` | H1-H6 headings |
| `image` | Image with src, alt, optional link |
| `button` | CTA button with text and href |
| `divider` | Horizontal divider line |
| `spacer` | Vertical spacing |
| `list` | Ordered or unordered lists |
| `card` | Card with image, title, description, CTA |
| `social` | Social media icon links |
| `header` | Email header with logo and nav |
| `footer` | Footer with links and unsubscribe |
| `section` | Grouping container with background/padding |
| `GridWrapper` | Grid layout for blocks |
| `FlexWrapper` | Flex layout for blocks |
| `ConditionalBlock` | Conditional rendering |

---

## Tips for Better Results

1. **Be specific** - Include user names, URLs, and specific content requirements
2. **Describe layout** - Mention grid, flex, sections when needed
3. **Specify blocks** - List the block types you want to include
4. **Include branding** - Mention colors, logos, or style preferences
5. **Set context** - Describe the purpose (welcome, digest, notification, etc.)

---

## Rate Limits

- **Per minute**: 60 requests
- **Daily quota**: 1000 requests
- **Monthly quota**: 30000 requests

Use `userId` parameter to track per-user usage.
