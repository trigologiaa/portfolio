import { describe, expect, it, vi } from "vitest";
import {
  type ContactDeps,
  handleContact,
} from "@/features/contact/handle-contact";

const OK_STATUS: number = 200;
const BAD_REQUEST_STATUS: number = 400;
const NUMBER_BODY: number = 42;

const valid = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  message: "Hello, I would like to talk about a project.",
  website: "",
};

function makeDeps(overrides: Partial<ContactDeps> = {}): ContactDeps {
  return {
    ip: "203.0.113.7",
    rateLimit: vi.fn(async () => true),
    sendEmail: vi.fn(async () => {}),
    ...overrides,
  };
}

describe("handleContact", (): void => {
  it("sends one email to the owner and answers 200", async (): Promise<void> => {
    const deps = makeDeps();
    const result = await handleContact({ ...valid, locale: "es" }, deps);
    expect(result).toEqual({ status: OK_STATUS, body: { ok: true } });
    expect(deps.sendEmail).toHaveBeenCalledTimes(1);
    expect(deps.sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        subject: "Portfolio contact: Ada Lovelace",
        replyTo: "ada@example.com",
        text: expect.stringContaining("Site language: es"),
      }),
    );
  });

  it("answers 400 with the errors of each field and sends nothing", async (): Promise<void> => {
    const deps = makeDeps();
    const result = await handleContact(
      { ...valid, email: "nope", message: "short" },
      deps,
    );
    expect(result.status).toBe(BAD_REQUEST_STATUS);
    expect(result.body).toEqual({
      ok: false,
      error: "invalid",
      fieldErrors: { email: ["email_invalid"], message: ["message_short"] },
    });
    expect(deps.sendEmail).not.toHaveBeenCalled();
  });

  it("does not use up the rate limit with invalid messages", async (): Promise<void> => {
    const deps = makeDeps();
    await handleContact({ ...valid, message: "short" }, deps);
    expect(deps.rateLimit).not.toHaveBeenCalled();
  });

  it("answers 400 when the body is not an object", async (): Promise<void> => {
    for (const body of [null, "text", NUMBER_BODY, undefined]) {
      expect((await handleContact(body, makeDeps())).status).toBe(
        BAD_REQUEST_STATUS,
      );
    }
  });

  it("falls back to English for an unknown language", async (): Promise<void> => {
    const deps = makeDeps();
    await handleContact({ ...valid, locale: "fr" }, deps);
    expect(deps.sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining("Site language: en"),
      }),
    );
  });
});
