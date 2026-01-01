import { createThreadConfig, resetCheckpointer } from "@/infra/checkpointer";
import { describe, it, expect, beforeEach, afterEach } from "vitest";

describe("Checkpointer", () => {
  beforeEach(() => {
    resetCheckpointer();
  });

  afterEach(() => {
    resetCheckpointer();
  });

  describe("createThreadConfig", () => {
    it("should create config with only thread_id", () => {
      const config = createThreadConfig("thread-123");

      expect(config).toEqual({
        configurable: {
          thread_id: "thread-123",
        },
      });
    });

    it("should create config with thread_id and user_id", () => {
      const config = createThreadConfig("thread-123", "user-456");

      expect(config).toEqual({
        configurable: {
          thread_id: "thread-123",
          user_id: "user-456",
        },
      });
    });

    it("should create config with all parameters", () => {
      const config = createThreadConfig("thread-123", "user-456", "tenant-789");

      expect(config).toEqual({
        configurable: {
          thread_id: "thread-123",
          user_id: "user-456",
          tenant_id: "tenant-789",
        },
      });
    });

    it("should not include undefined user_id", () => {
      const config = createThreadConfig("thread-123", undefined, "tenant-789");

      expect(config).toEqual({
        configurable: {
          thread_id: "thread-123",
          tenant_id: "tenant-789",
        },
      });
    });
  });
});
