import { describe, expect, it } from "vitest";
import { buildEmailMessage } from "@/features/contact/email-message";

const input = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  message: "Hello,\nI would like to talk about a project.",
};

describe("buildEmailMessage", (): void => {
  it("builds a subject with the name of the sender", (): void => {
    expect(buildEmailMessage(input, "en").subject).toBe(
      "Portfolio contact: Ada Lovelace",
    );
  });

  it("removes line breaks from the subject (header injection)", (): void => {
    const message = buildEmailMessage(
      { ...input, name: "Ada\r\nBcc: spam@example.com" },
      "en",
    );
    expect(message.subject).not.toMatch(/[\r\n]/);
  });

  it("writes the body as plain text with the sender, the language and the message", (): void => {
    const { text } = buildEmailMessage(input, "es");
    expect(text).toContain("From: Ada Lovelace <ada@example.com>");
    expect(text).toContain("Site language: es");
    expect(text).toContain("Hello,\nI would like to talk about a project.");
  });

  it("keeps markup as literal text instead of interpreting it", (): void => {
    const { text } = buildEmailMessage(
      { ...input, message: "<script>alert(1)</script> hi there" },
      "en",
    );
    expect(text).toContain("<script>alert(1)</script> hi there");
  });

  it("returns the sender address so it can be used as reply-to", (): void => {
    expect(buildEmailMessage(input, "en").replyTo).toBe("ada@example.com");
  });
});
