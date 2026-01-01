import { EmailAgentOutput } from "@/application/ai/outputSchemas";
import { renderEmail } from "@/application/renderer/renderEmail";
import { describe, it, expect, vi } from "vitest";

vi.mock("@/application/ai/agent", () => ({
  agent: {
    invoke: vi.fn().mockImplementation(({ messages }) => {
      if (messages.includes("welcome")) {
        return JSON.stringify({
          template: "welcome",
          subject: "Welcome!",
          props: { username: "Alex", actionUrl: "https://example.com" },
        });
      }
      if (messages.includes("media digest")) {
        return JSON.stringify({
          template: "media_digest",
          subject: "Media Digest",
          props: {
            username: "Alex",
            blocks: [
              { type: "text", value: "Hello" },
              { type: "image", url: "https://example.com/img.png", alt: "Img" },
            ],
          },
        });
      }
    }),
  },
}));

describe("renderEmail", () => {
  it("renders welcome email correctly", async () => {
    const output: EmailAgentOutput = {
      template: "welcome",
      subject: "Welcome!",
      summary: "Created a welcome email for new user.",
      props: { username: "Alex", actionUrl: "https://example.com" },
    };

    const html = await renderEmail(output);
    expect(html).toContain("Alex");
    expect(html).toContain("https://example.com");
  });

  it("renders media digest email correctly", async () => {
    const output: EmailAgentOutput = {
      template: "media_digest",
      subject: "Digest",
      summary: "Created a media digest with 2 blocks.",
      props: {
        username: "Alex",
        blocks: [
          { type: "text", value: "Hello" },
          { type: "image", url: "https://example.com/img.png", alt: "Img" },
        ],
      },
    };

    const html = await renderEmail(output);
    expect(html).toContain("Hello");
    expect(html).toContain("https://example.com/img.png");
  });
});
