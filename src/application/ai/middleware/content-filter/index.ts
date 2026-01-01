import { createMiddleware, AIMessage } from "langchain";
import { logger } from "@/core/logger";
import { DEFAULT_BANNED_KEYWORDS } from "@/application/ai/middleware/content-filter/constants";
import { DEFAULT_REJECTION_MESSAGE } from "@/application/ai/middleware/content-filter/messages";
import { ContentFilterConfig } from "@/application/ai/middleware/content-filter/config";

/**
 * Creates a content filter guardrail middleware that blocks requests
 * containing inappropriate or potentially harmful content.
 *
 * This middleware runs before the agent processes any request and:
 * 1. Checks the user's message for banned keywords
 * 2. Optionally applies a custom filter function
 * 3. Blocks the request with a polite rejection if violations are found
 *
 * @param config - Configuration options for the filter
 * @returns Middleware function to add to the agent
 *
 * @example
 * ```ts
 * const agent = createAgent({
 *   model: "gpt-4o",
 *   middleware: [
 *     contentFilterMiddleware({
 *       bannedKeywords: ["hack", "exploit"],
 *       logBlocked: true,
 *     }),
 *   ],
 * });
 * ```
 */
export function contentFilterMiddleware(config: ContentFilterConfig = {}) {
  const {
    bannedKeywords = DEFAULT_BANNED_KEYWORDS,
    rejectionMessage = DEFAULT_REJECTION_MESSAGE,
    logBlocked = true,
    customFilter,
  } = config;

  const normalizedKeywords = bannedKeywords.map((kw) => kw.toLowerCase());

  return createMiddleware({
    name: "ContentFilterMiddleware",
    beforeAgent: {
      hook: (state) => {
        if (!state.messages || state.messages.length === 0) {
          return;
        }

        const lastMessage = state.messages.at(-1);
        if (!lastMessage || lastMessage.type !== "human") {
          return;
        }

        const content = lastMessage.content.toString().toLowerCase();

        for (const keyword of normalizedKeywords) {
          if (content.includes(keyword)) {
            if (logBlocked) {
              logger.warn(
                { keyword, contentLength: content.length },
                "Content blocked by keyword filter"
              );
            }

            return {
              messages: [new AIMessage(rejectionMessage)],
              jumpTo: "end" as const,
            };
          }
        }

        if (customFilter && customFilter(content)) {
          if (logBlocked) {
            logger.warn(
              { contentLength: content.length },
              "Content blocked by custom filter"
            );
          }

          return {
            messages: [new AIMessage(rejectionMessage)],
            jumpTo: "end" as const,
          };
        }

        return;
      },
      canJumpTo: ["end"],
    },
  });
}
