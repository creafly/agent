import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";

export const listTemplatesTool = new DynamicStructuredTool({
  name: "list_templates",
  description:
    "Returns all available email templates with their descriptions and required props. Use this to understand which template to use for the task.",
  schema: z.object({}),
  func: async () => {
    return {
      templates: [
        {
          name: "welcome",
          description:
            "Simple welcome email for new users. Use for basic welcome/onboarding messages with a single CTA button.",
          requiredProps: {
            username: "string - The recipient's name",
            actionUrl: "string - URL for the main call-to-action button",
          },
          bestFor: [
            "New user welcome",
            "Account activation",
            "Simple onboarding",
          ],
          limitations: "Fixed layout, no custom blocks",
        },
        {
          name: "media_digest",
          description:
            "FLEXIBLE UNIVERSAL TEMPLATE - Use this for ANY custom email design. Build rich layouts using blocks: headers, sections, cards, grids, images, buttons, text, lists, social links, footers, and more. Perfect for promotions, announcements, digests, and any creative email design.",
          requiredProps: {
            blocks:
              "Block[] - Array of content blocks that make up the email body",
          },
          bestFor: [
            "Promotional emails (sales, discounts, Black Friday)",
            "Content digests",
            "Product announcements",
            "Event invitations",
            "Marketing campaigns",
            "Any custom designed email",
          ],
          availableBlocks: [
            "header - Logo and navigation",
            "heading - Titles (h1-h6)",
            "text - Paragraphs with rich styling",
            "image - Images with links and styling",
            "button - CTA buttons",
            "card_container - Product/content cards with header, content, footer",
            "list - Bulleted or numbered lists",
            "divider - Horizontal line separator",
            "spacer - Vertical spacing",
            "section - Container for grouping blocks",
            "grid_wrapper - Multi-column layouts",
            "flex_wrapper - Flexible row/column layouts",
            "footer - Company info, links, unsubscribe",
          ],
          note: "Use describe_blocks tool to get full details on each block type and styling options",
        },
        {
          name: "newsletter",
          description:
            "FLEXIBLE NEWSLETTER TEMPLATE - Build rich newsletter layouts using blocks. Perfect for article-based content, blog digests, and content curation with custom design.",
          requiredProps: {
            blocks:
              "Block[] - Array of content blocks that make up the newsletter",
          },
          bestFor: [
            "Blog newsletters",
            "Article digests",
            "Content curation",
            "Weekly/monthly updates",
            "News roundups",
          ],
          availableBlocks: [
            "header - Logo and branding",
            "heading - Section titles (h1-h6)",
            "text - Article excerpts and descriptions",
            "image - Featured images",
            "button - Read more CTAs",
            "card_container - Article cards with header, content, footer",
            "divider - Section separators",
            "spacer - Vertical spacing",
            "footer - Unsubscribe link and company info",
          ],
          note: "Use describe_blocks tool to get full details on each block type and styling options",
        },
        {
          name: "order_confirmation",
          description:
            "Order confirmation email with items, totals, and tracking. Use for e-commerce order receipts.",
          requiredProps: {
            customerName: "string - Customer's name",
            orderId: "string - Order number",
            orderDate: "string - Date of order",
            items: "OrderItem[] - Array of ordered items with name, quantity, price",
            subtotal: "string - Subtotal amount",
            shipping: "string - Shipping cost",
            total: "string - Total amount",
          },
          optionalProps: {
            trackingUrl: "string - URL for tracking the order",
            brandName: "string - Company/brand name",
            primaryColor: "string - Brand primary color",
            logoUrl: "string - Brand logo URL",
          },
          bestFor: [
            "E-commerce order confirmations",
            "Purchase receipts",
            "Order summaries",
          ],
          limitations: "Fixed layout for order display",
        },
        {
          name: "password_reset",
          description:
            "Password reset email with secure link. Use for authentication recovery flows.",
          requiredProps: {
            username: "string - User's name",
            resetUrl: "string - Secure password reset URL",
          },
          optionalProps: {
            expiryHours: "number - Hours until link expires",
            brandName: "string - Company/brand name",
            primaryColor: "string - Brand primary color",
            logoUrl: "string - Brand logo URL",
          },
          bestFor: [
            "Password reset",
            "Account recovery",
            "Security notifications",
          ],
          limitations: "Fixed security-focused layout",
        },
      ],
      recommendation:
        "For promotional emails or any custom design, use 'media_digest'. For article-based newsletters, use 'newsletter'. Both support full block customization. Use 'welcome', 'order_confirmation', or 'password_reset' only for their specific use cases.",
    };
  },
});
