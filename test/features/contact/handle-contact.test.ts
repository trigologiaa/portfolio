import { describe, expect, it, vi } from "vitest";
import {
  type ContactDeps,
  type ContactResult,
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
    const deps: ContactDeps = makeDeps();
    const result: ContactResult = await handleContact(
      { ...valid, locale: "es" },
      deps,
    );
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
    const deps: ContactDeps = makeDeps();
    const result: ContactResult = await handleContact(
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
    const deps: ContactDeps = makeDeps();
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
    const deps: ContactDeps = makeDeps();
    await handleContact({ ...valid, locale: "fr" }, deps);
    expect(deps.sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining("Site language: en"),
      }),
    );
  });

  it("pretends it worked and sends nothing when the hidden field is filled", async (): Promise<void> => {
    const deps: ContactDeps = makeDeps();
    const result: ContactResult = await handleContact(
      { ...valid, website: "https://spam.example.com" },
      deps,
    );
    expect(result).toEqual({ status: 200, body: { ok: true } });
    expect(deps.sendEmail).not.toHaveBeenCalled();
  });

  it("does not spend the rate limit on a bot", async (): Promise<void> => {
    const deps: ContactDeps = makeDeps();
    await handleContact({ ...valid, website: "x" }, deps);
    expect(deps.rateLimit).not.toHaveBeenCalled();
  });

  it("trats a blank hidden field as empty", async (): Promise<void> => {
    const deps: ContactDeps = makeDeps();
    await handleContact({ ...valid, website: "   " }, deps);
    expect(deps.sendEmail).toHaveBeenCalledTimes(1);
  });

  it("catches a bot even when the other fields are invalid (no useful errors for it)", async (): Promise<void> => {
    const result: ContactResult = await handleContact(
      { name: "", website: "x" },
      makeDeps(),
    );
    expect(result).toEqual({ status: 200, body: { ok: true } });
  });

  it("answers 429 and sends nothing when the IP exceed the limit", async (): Promise<void> => {
    const deps: ContactDeps = makeDeps({ rateLimit: vi.fn(async () => false) });
    const result: ContactResult = await handleContact(valid, deps);
    expect(result).toEqual({
      status: 429,
      body: { ok: false, error: "rate_limited" },
    });
    expect(deps.sendEmail).not.toHaveBeenCalled();
  });

  it("asks the limiter about the IP of the visitor", async (): Promise<void> => {
    const deps: ContactDeps = makeDeps({ ip: "198.51.100.9" });
    await handleContact(valid, deps);
    expect(deps.rateLimit).toHaveBeenCalledWith("198.51.100.9");
  });

  it("answers 502 when the email provider fails", async (): Promise<void> => {
    const deps: ContactDeps = makeDeps({
      sendEmail: vi.fn(() => {
        throw new Error("provider down");
      }),
    });
    const result: ContactResult = await handleContact(valid, deps);
    expect(result).toEqual({
      status: 502,
      body: { ok: false, error: "delivery_failed" },
    });
  });

  it("does not leak the provider error to the visitor", async (): Promise<void> => {
    const deps: ContactDeps = makeDeps({
      sendEmail: vi.fn(() => {
        throw new Error("API key re_secret is invalid");
      }),
    });
    const result: ContactResult = await handleContact(valid, deps);
    expect(JSON.stringify(result)).not.toContain("re_secret");
  });
});
