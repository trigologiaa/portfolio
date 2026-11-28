import { describe, expect, it, type Mock, vi } from "vitest";
import type { EmailMessage } from "@/features/contact/email-message";
import {
  createResendSender,
  type EmailConfig,
  readEmailConfig,
} from "@/features/contact/email-sender";

type Send = Parameters<typeof createResendSender>[1]["emails"]["send"];

const message: EmailMessage = {
  subject: "Portfolio contact: Ada",
  text: "From: Ada",
  replyTo: "ada@example.com",
};
const config: EmailConfig = {
  apiKey: "re_key",
  to: "me@example.com",
  from: "Portfolio <onboarding@resend.dev>",
};

describe("readEmailConfig", (): void => {
  it("reads the three variables", (): void => {
    expect(
      readEmailConfig(
        Object.fromEntries([
          ["RESEND_API_KEY", "re_key"],
          ["CONTACT_TO_EMAIL", "me@example.com"],
          ["CONTACT_FROM_EMAIL", "Portfolio <onboarding@resend.dev>"],
        ]),
      ),
    ).toEqual({ ok: true, config });
  });

  it("names every missing variable", (): void => {
    expect(
      readEmailConfig(Object.fromEntries([["RESEND_API_KEY", "re_key"]])),
    ).toEqual({
      ok: false,
      missing: ["CONTACT_TO_EMAIL", "CONTACT_FROM_EMAIL"],
    });
  });
});

describe("createResendSender", (): void => {
  it("sends the message to the owner with the sender as reply-to", async (): Promise<void> => {
    const send: Mock<Send> = vi.fn<Send>().mockResolvedValue({ error: null });
    await createResendSender(config, { emails: { send } })(message);
    expect(send).toHaveBeenCalledWith({
      from: config.from,
      to: config.to,
      replyTo: "ada@example.com",
      subject: message.subject,
      text: message.text,
    });
  });

  it("throws when Resend answers with an error", async (): Promise<void> => {
    const send: Mock<Send> = vi
      .fn<Send>()
      .mockResolvedValue({ error: { message: "bad" } });
    await expect(
      createResendSender(config, { emails: { send } })(message),
    ).rejects.toThrow();
  });

  it("throws when the request itself fails", async (): Promise<void> => {
    const send: Mock<Send> = vi
      .fn<Send>()
      .mockRejectedValue(new Error("network"));
    await expect(
      createResendSender(config, { emails: { send } })(message),
    ).rejects.toThrow("network");
  });
});
