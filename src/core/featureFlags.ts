import { z } from "zod";

const EnvSchema = z.object({
  ENABLE_MEDIA_DIGEST: z
    .preprocess((val) => val === "true", z.boolean())
    .default(false),
  ENABLE_WELCOME: z
    .preprocess((val) => val === "true", z.boolean())
    .default(true),
});

export const featureFlags = EnvSchema.parse(process.env);
