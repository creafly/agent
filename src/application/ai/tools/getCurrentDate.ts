import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";

export const getCurrentDateTool = new DynamicStructuredTool({
  name: "get_current_date",
  description:
    "Returns the current date and time in various formats. Use this when you need to include today's date, current time, or formatted date strings in emails.",
  schema: z.object({
    timezone: z
      .string()
      .optional()
      .describe(
        "IANA timezone (e.g., 'America/New_York', 'Europe/London', 'Asia/Tokyo'). Defaults to UTC."
      ),
    locale: z
      .string()
      .optional()
      .describe(
        "Locale for formatting (e.g., 'en-US', 'ru-RU', 'de-DE'). Defaults to 'en-US'."
      ),
  }),
  func: async ({ timezone = "UTC", locale = "en-US" }) => {
    const now = new Date();

    const formatOptions = (
      options: Intl.DateTimeFormatOptions
    ): string => {
      try {
        return new Intl.DateTimeFormat(locale, {
          ...options,
          timeZone: timezone,
        }).format(now);
      } catch {
        return new Intl.DateTimeFormat("en-US", {
          ...options,
          timeZone: "UTC",
        }).format(now);
      }
    };

    return {
      iso: now.toISOString(),
      timestamp: now.getTime(),
      timezone,
      locale,
      formatted: {
        full: formatOptions({
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        }),
        long: formatOptions({
          year: "numeric",
          month: "long",
          day: "numeric",
        }),
        medium: formatOptions({
          year: "numeric",
          month: "short",
          day: "numeric",
        }),
        short: formatOptions({
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }),
        monthYear: formatOptions({
          year: "numeric",
          month: "long",
        }),
        dayMonth: formatOptions({
          month: "long",
          day: "numeric",
        }),
        time: formatOptions({
          hour: "2-digit",
          minute: "2-digit",
        }),
        dateTime: formatOptions({
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
      components: {
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        day: now.getDate(),
        weekday: now.getDay(),
        hour: now.getHours(),
        minute: now.getMinutes(),
      },
    };
  },
});
