import { featureFlags } from "@/core/featureFlags";
import { expect, it } from "vitest";

it("feature flags parsed correctly", () => {
  expect(typeof featureFlags.ENABLE_WELCOME).toBe("boolean");
  expect(typeof featureFlags.ENABLE_MEDIA_DIGEST).toBe("boolean");
});
