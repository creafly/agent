import { evaluateCondition } from "@/blocks/components/ConditionalBlock";
import { describe, it, expect } from "vitest";

describe("ConditionalBlock - evaluateCondition", () => {
  describe("truthy/falsy checks", () => {
    it("returns true for truthy values", () => {
      expect(evaluateCondition("value", { value: true })).toBe(true);
      expect(evaluateCondition("value", { value: 1 })).toBe(true);
      expect(evaluateCondition("value", { value: "hello" })).toBe(true);
      expect(evaluateCondition("value", { value: [1, 2] })).toBe(true);
      expect(evaluateCondition("value", { value: { a: 1 } })).toBe(true);
    });

    it("returns false for falsy values", () => {
      expect(evaluateCondition("value", { value: false })).toBe(false);
      expect(evaluateCondition("value", { value: 0 })).toBe(false);
      expect(evaluateCondition("value", { value: "" })).toBe(false);
      expect(evaluateCondition("value", { value: null })).toBe(false);
      expect(evaluateCondition("value", { value: undefined })).toBe(false);
    });

    it("handles negation operator", () => {
      expect(evaluateCondition("!value", { value: false })).toBe(true);
      expect(evaluateCondition("!value", { value: true })).toBe(false);
      expect(evaluateCondition("!value", { value: null })).toBe(true);
    });
  });

  describe("nested property access", () => {
    it("accesses nested properties with dot notation", () => {
      const context = {
        user: {
          profile: {
            name: "Alex",
            isPremium: true,
          },
        },
      };

      expect(evaluateCondition("user.profile.name", context)).toBe(true);
      expect(evaluateCondition("user.profile.isPremium", context)).toBe(true);
      expect(evaluateCondition("user.profile.nonexistent", context)).toBe(
        false
      );
    });

    it("returns false for non-existent paths", () => {
      expect(evaluateCondition("user.profile.name", {})).toBe(false);
      expect(evaluateCondition("a.b.c.d", { a: { b: null } })).toBe(false);
    });
  });

  describe("comparison operators", () => {
    it("handles equality (==)", () => {
      expect(evaluateCondition("value == 5", { value: 5 })).toBe(true);
      expect(evaluateCondition("value == 5", { value: "5" })).toBe(true);
      expect(evaluateCondition("value == 5", { value: 6 })).toBe(false);
    });

    it("handles strict equality (===)", () => {
      expect(evaluateCondition("value === 5", { value: 5 })).toBe(true);
      expect(evaluateCondition("value === 5", { value: "5" })).toBe(false);
    });

    it("handles inequality (!=)", () => {
      expect(evaluateCondition("value != 5", { value: 6 })).toBe(true);
      expect(evaluateCondition("value != 5", { value: 5 })).toBe(false);
    });

    it("handles strict inequality (!==)", () => {
      expect(evaluateCondition("value !== 5", { value: "5" })).toBe(true);
      expect(evaluateCondition("value !== 5", { value: 5 })).toBe(false);
    });

    it("handles greater than (>)", () => {
      expect(evaluateCondition("value > 5", { value: 10 })).toBe(true);
      expect(evaluateCondition("value > 5", { value: 5 })).toBe(false);
      expect(evaluateCondition("value > 5", { value: 3 })).toBe(false);
    });

    it("handles less than (<)", () => {
      expect(evaluateCondition("value < 5", { value: 3 })).toBe(true);
      expect(evaluateCondition("value < 5", { value: 5 })).toBe(false);
    });

    it("handles greater than or equal (>=)", () => {
      expect(evaluateCondition("value >= 5", { value: 5 })).toBe(true);
      expect(evaluateCondition("value >= 5", { value: 6 })).toBe(true);
      expect(evaluateCondition("value >= 5", { value: 4 })).toBe(false);
    });

    it("handles less than or equal (<=)", () => {
      expect(evaluateCondition("value <= 5", { value: 5 })).toBe(true);
      expect(evaluateCondition("value <= 5", { value: 4 })).toBe(true);
      expect(evaluateCondition("value <= 5", { value: 6 })).toBe(false);
    });
  });

  describe("string comparison with literals", () => {
    it("compares with single-quoted strings", () => {
      expect(evaluateCondition("plan == 'premium'", { plan: "premium" })).toBe(
        true
      );
      expect(evaluateCondition("plan == 'basic'", { plan: "premium" })).toBe(
        false
      );
    });

    it("compares with double-quoted strings", () => {
      expect(evaluateCondition('plan == "premium"', { plan: "premium" })).toBe(
        true
      );
    });
  });

  describe("string operators", () => {
    it("handles contains operator", () => {
      expect(
        evaluateCondition("email contains '@'", { email: "test@example.com" })
      ).toBe(true);
      expect(
        evaluateCondition("email contains 'xyz'", { email: "test@example.com" })
      ).toBe(false);
    });

    it("handles startsWith operator", () => {
      expect(
        evaluateCondition("url startsWith 'https'", {
          url: "https://example.com",
        })
      ).toBe(true);
      expect(
        evaluateCondition("url startsWith 'http:'", {
          url: "https://example.com",
        })
      ).toBe(false);
    });

    it("handles endsWith operator", () => {
      expect(
        evaluateCondition("email endsWith '.com'", {
          email: "test@example.com",
        })
      ).toBe(true);
      expect(
        evaluateCondition("email endsWith '.org'", {
          email: "test@example.com",
        })
      ).toBe(false);
    });

    it("handles matches operator (regex)", () => {
      expect(
        evaluateCondition("email matches '^[a-z]+@[a-z]+\\.[a-z]+$'", {
          email: "test@example.com",
        })
      ).toBe(true);
      expect(
        evaluateCondition("email matches '^[0-9]+$'", {
          email: "test@example.com",
        })
      ).toBe(false);
    });
  });

  describe("array operators", () => {
    it("handles in operator for arrays", () => {
      expect(
        evaluateCondition("role in ['admin', 'moderator']", { role: "admin" })
      ).toBe(true);
      expect(
        evaluateCondition("role in ['admin', 'moderator']", { role: "user" })
      ).toBe(false);
    });

    it("handles contains operator for arrays", () => {
      expect(
        evaluateCondition("roles contains 'admin'", {
          roles: ["user", "admin"],
        })
      ).toBe(true);
      expect(
        evaluateCondition("roles contains 'superuser'", {
          roles: ["user", "admin"],
        })
      ).toBe(false);
    });
  });

  describe("empty/notEmpty operators", () => {
    it("handles empty operator", () => {
      expect(evaluateCondition("items.empty", { items: [] })).toBe(true);
      expect(evaluateCondition("items.empty", { items: [1] })).toBe(false);
      expect(evaluateCondition("name.empty", { name: "" })).toBe(true);
      expect(evaluateCondition("name.empty", { name: "Alex" })).toBe(false);
      expect(evaluateCondition("data.empty", { data: null })).toBe(true);
      expect(evaluateCondition("obj.empty", { obj: {} })).toBe(true);
    });

    it("handles notEmpty operator", () => {
      expect(evaluateCondition("items.notEmpty", { items: [1, 2] })).toBe(true);
      expect(evaluateCondition("items.notEmpty", { items: [] })).toBe(false);
      expect(evaluateCondition("name.notEmpty", { name: "Alex" })).toBe(true);
      expect(evaluateCondition("name.notEmpty", { name: "" })).toBe(false);
    });
  });

  describe("logical operators", () => {
    it("handles AND (&&) operator", () => {
      expect(
        evaluateCondition("isActive && isPremium", {
          isActive: true,
          isPremium: true,
        })
      ).toBe(true);
      expect(
        evaluateCondition("isActive && isPremium", {
          isActive: true,
          isPremium: false,
        })
      ).toBe(false);
      expect(
        evaluateCondition("isActive && isPremium", {
          isActive: false,
          isPremium: true,
        })
      ).toBe(false);
    });

    it("handles OR (||) operator", () => {
      expect(
        evaluateCondition("isAdmin || isMod", { isAdmin: true, isMod: false })
      ).toBe(true);
      expect(
        evaluateCondition("isAdmin || isMod", { isAdmin: false, isMod: true })
      ).toBe(true);
      expect(
        evaluateCondition("isAdmin || isMod", { isAdmin: false, isMod: false })
      ).toBe(false);
    });

    it("handles combined conditions", () => {
      const context = {
        user: { plan: "premium", isVerified: true },
      };

      expect(
        evaluateCondition("user.plan == 'premium' && user.isVerified", context)
      ).toBe(true);

      expect(
        evaluateCondition("user.plan == 'basic' || user.isVerified", context)
      ).toBe(true);
    });
  });

  describe("edge cases", () => {
    it("handles whitespace in conditions", () => {
      expect(evaluateCondition("  value  ", { value: true })).toBe(true);
      expect(evaluateCondition("value   ==   5", { value: 5 })).toBe(true);
    });

    it("handles boolean literals", () => {
      expect(evaluateCondition("value == true", { value: true })).toBe(true);
      expect(evaluateCondition("value == false", { value: false })).toBe(true);
    });

    it("handles null literal", () => {
      expect(evaluateCondition("value == null", { value: null })).toBe(true);
    });

    it("returns false for invalid conditions", () => {
      expect(evaluateCondition("", {})).toBe(false);
    });

    it("safely handles malicious input", () => {
      expect(evaluateCondition("constructor.prototype", {})).toBe(false);
      expect(evaluateCondition("eval('alert(1)')", {})).toBe(false);
      expect(evaluateCondition("Function('return 1')()", {})).toBe(false);
      expect(
        evaluateCondition("value == '${process.exit()}'", { value: "test" })
      ).toBe(false);
    });
  });
});
