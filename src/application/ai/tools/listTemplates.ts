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
            "FLEXIBLE UNIVERSAL TEMPLATE - Use this for ANY custom email design. Build rich layouts using blocks: headers, sections, cards, grids, images, buttons, text, lists, social links, footers, and more. Perfect for newsletters, promotions, announcements, digests, and any creative email design.",
          requiredProps: {
            username: "string - The recipient's name",
            blocks:
              "Block[] - Array of content blocks that make up the email body",
          },
          bestFor: [
            "Promotional emails (sales, discounts, Black Friday)",
            "Newsletters and digests",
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
            "card - Product/content cards with image, title, description, CTA",
            "list - Bulleted or numbered lists",
            "divider - Horizontal line separator",
            "spacer - Vertical spacing",
            "section - Container for grouping blocks",
            "grid_wrapper - Multi-column layouts",
            "flex_wrapper - Flexible row/column layouts",
            "social - Social media icon links",
            "footer - Company info, links, unsubscribe",
          ],
          note: "Use describe_blocks tool to get full details on each block type and styling options",
        },
      ],
      recommendation:
        "For promotional emails, newsletters, or any custom design, ALWAYS use 'media_digest' template with appropriate blocks. Use 'welcome' only for simple welcome emails with a single CTA.",
    };
  },
});
