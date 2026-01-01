import { runEmailAgentWithRetry } from "@/application/ai/runAgent.js";
import { EmailGeneratorOutputSchema } from "@/application/ai/subagents/email-generator/schemas";
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/infra/cache", () => ({
  agentCache: {
    get: vi.fn().mockReturnValue(null),
    set: vi.fn(),
    stats: vi.fn().mockReturnValue({}),
  },
}));

vi.mock("@/infra/rateLimiter", () => ({
  rateLimiter: {
    consume: vi.fn().mockReturnValue(true),
    getUsage: vi.fn().mockReturnValue({}),
  },
}));

vi.mock("@/infra/monitoring", () => ({
  monitoring: {
    increment: vi.fn(),
    histogram: vi.fn(),
    getStats: vi.fn().mockReturnValue({}),
  },
}));

vi.mock("@/core/logger", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}));

const mockInvoke = vi.fn();

vi.mock("@/application/ai/agent", () => {
  const mockAgent = {
    invoke: (...args: unknown[]) => mockInvoke(...args),
  };
  return {
    emailAgent: mockAgent,
    getEmailAgent: vi.fn().mockResolvedValue(mockAgent),
  };
});

describe("Email Agent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Welcome Email", () => {
    it("returns valid JSON for a welcome email", async () => {
      const welcomeOutput = {
        template: "welcome",
        subject: "Welcome!",
        summary: "Created a welcome email for Alex with action URL.",
        props: { username: "Alex", actionUrl: "https://example.com" },
      };

      mockInvoke.mockResolvedValueOnce({
        messages: [
          {
            type: "tool",
            name: "generate_email",
            content: JSON.stringify(welcomeOutput),
          },
        ],
      });

      const task =
        "Generate welcome email for user Alex with actionUrl https://example.com";

      const result = await runEmailAgentWithRetry(task);

      expect(result).toBeDefined();
      expect(result.output).toBeDefined();
      expect(result.latencyMs).toBeGreaterThanOrEqual(0);

      expect(() =>
        EmailGeneratorOutputSchema.parse(result.output)
      ).not.toThrow();
      expect(result.output.template).toBe("welcome");

      if (result.output.template === "welcome") {
        expect(result.output.props.actionUrl).toBe("https://example.com");
      }
    });
  });

  describe("Media Digest Email", () => {
    it("returns valid JSON for a media digest email", async () => {
      const mediaDigestOutput = {
        template: "media_digest",
        subject: "Media Digest",
        summary: "Created a media digest email with text and image blocks.",
        props: {
          username: "Alex",
          blocks: [
            { type: "text", value: "Hello" },
            { type: "image", url: "https://example.com/img.png", alt: "Img" },
          ],
        },
      };

      mockInvoke.mockResolvedValueOnce({
        messages: [
          {
            type: "tool",
            name: "generate_email",
            content: JSON.stringify(mediaDigestOutput),
          },
        ],
      });

      const task = "Generate media digest email for user Alex with some blocks";

      const result = await runEmailAgentWithRetry(task);

      expect(result).toBeDefined();
      expect(result.output).toBeDefined();
      expect(result.latencyMs).toBeGreaterThanOrEqual(0);

      expect(() =>
        EmailGeneratorOutputSchema.parse(result.output)
      ).not.toThrow();
      expect(result.output.template).toBe("media_digest");

      if (result.output.template === "media_digest") {
        expect(Array.isArray(result.output.props.blocks)).toBe(true);
      }
    });
  });

  describe("Order Confirmation Email", () => {
    it("returns valid JSON for an order confirmation email", async () => {
      const orderOutput = {
        template: "order_confirmation",
        subject: "Order #12345 Confirmed",
        summary: "Created order confirmation email for order #12345 with 2 items totaling $135.00.",
        props: {
          customerName: "John Doe",
          orderId: "12345",
          orderDate: "2024-01-15",
          items: [
            { name: "Product A", quantity: 2, price: "$50.00" },
            { name: "Product B", quantity: 1, price: "$25.00" },
          ],
          subtotal: "$125.00",
          shipping: "$10.00",
          total: "$135.00",
          trackingUrl: "https://example.com/track/12345",
        },
      };

      mockInvoke.mockResolvedValueOnce({
        messages: [
          {
            type: "tool",
            name: "generate_email",
            content: JSON.stringify(orderOutput),
          },
        ],
      });

      const task = "Generate order confirmation email for order #12345";

      const result = await runEmailAgentWithRetry(task);

      expect(result).toBeDefined();
      expect(result.output.template).toBe("order_confirmation");

      if (result.output.template === "order_confirmation") {
        expect(result.output.props.orderId).toBe("12345");
        expect(result.output.props.items).toHaveLength(2);
      }
    });
  });

  describe("Password Reset Email", () => {
    it("returns valid JSON for a password reset email", async () => {
      const resetOutput = {
        template: "password_reset",
        subject: "Reset Your Password",
        summary: "Created password reset email for user john_doe with 24-hour expiry.",
        props: {
          username: "john_doe",
          resetUrl: "https://example.com/reset?token=abc123",
          expiryHours: 24,
        },
      };

      mockInvoke.mockResolvedValueOnce({
        messages: [
          {
            type: "tool",
            name: "generate_email",
            content: JSON.stringify(resetOutput),
          },
        ],
      });

      const task = "Generate password reset email for user john_doe";

      const result = await runEmailAgentWithRetry(task);

      expect(result).toBeDefined();
      expect(result.output.template).toBe("password_reset");

      if (result.output.template === "password_reset") {
        expect(result.output.props.resetUrl).toContain("reset");
      }
    });
  });

  describe("Newsletter Email", () => {
    it("returns valid JSON for a newsletter email", async () => {
      const newsletterOutput = {
        template: "newsletter",
        subject: "Weekly Tech Digest",
        summary: "Created weekly newsletter issue #42 with 1 article about AI advances.",
        props: {
          subscriberName: "Jane",
          issueNumber: "42",
          date: "2024-01-15",
          articles: [
            {
              title: "AI Advances",
              excerpt: "Latest in AI...",
              url: "https://example.com/ai",
              category: "Technology",
            },
          ],
          unsubscribeUrl: "https://example.com/unsubscribe",
        },
      };

      mockInvoke.mockResolvedValueOnce({
        messages: [
          {
            type: "tool",
            name: "generate_email",
            content: JSON.stringify(newsletterOutput),
          },
        ],
      });

      const task = "Generate weekly newsletter with tech articles";

      const result = await runEmailAgentWithRetry(task);

      expect(result).toBeDefined();
      expect(result.output.template).toBe("newsletter");

      if (result.output.template === "newsletter") {
        expect(result.output.props.articles).toHaveLength(1);
        expect(result.output.props.unsubscribeUrl).toBeDefined();
      }
    });
  });
});
