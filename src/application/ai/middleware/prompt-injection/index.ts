import { createMiddleware, AIMessage } from "langchain";
import { logger } from "@/core/logger";
import { PromptInjectionConfig } from "@/application/ai/middleware/prompt-injection/config";
import { INJECTION_PATTERNS } from "@/application/ai/middleware/prompt-injection/patterns";

/**
 * Creates a prompt injection detection middleware that blocks
 * attempts to manipulate or override the agent's instructions.
 *
 * @param config - Configuration options
 * @returns Middleware function to add to the agent
 *
 * @example
 * ```ts
 * const agent = createAgent({
 *   model: "gpt-4o",
 *   middleware: [
 *     promptInjectionMiddleware(),
 *   ],
 * });
 * ```
 */
export function promptInjectionMiddleware(config: PromptInjectionConfig = {}) {
  const {
    additionalPatterns = [],
    rejectionMessage = "I cannot process this request as it appears to contain instructions that could compromise my operation.",
    logBlocked = true,
  } = config;

  const allPatterns = [...INJECTION_PATTERNS, ...additionalPatterns];

  return createMiddleware({
    name: "PromptInjectionMiddleware",
    beforeAgent: {
      hook: (state) => {
        if (!state.messages || state.messages.length === 0) {
          return;
        }

        const lastMessage = state.messages.at(-1);
        if (!lastMessage || lastMessage.type !== "human") {
          return;
        }

        const content = lastMessage.content.toString();

        for (const pattern of allPatterns) {
          if (pattern.test(content)) {
            if (logBlocked) {
              logger.warn(
                { pattern: pattern.source },
                "Potential prompt injection blocked"
              );
            }

            return {
              messages: [new AIMessage(rejectionMessage)],
              jumpTo: "end" as const,
            };
          }
        }

        return;
      },
      canJumpTo: ["end"],
    },
  });
}
