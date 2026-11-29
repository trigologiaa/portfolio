// @vitest-environment node
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import type { EmailSender } from "@/features/contact/email-sender";
import type { ContactResponse } from "@/features/contact/handle-contact";
import type { RateLimiter } from "@/features/contact/rate-limiter";
import type { ContactInput, FieldErrors } from "@/features/contact/schema";

interface ServiceMocks {
  sendEmail: Mock<EmailSender>;
  rateLimit: Mock<RateLimiter>;
}

const OK_STATUS: number = 200;
const BAD_REQUEST_STATUS: number = 400;
const TOO_MANY_REQUESTS_STATUS: number = 429;

const { sendEmail, rateLimit }: ServiceMocks = vi.hoisted(
  (): ServiceMocks => ({
    sendEmail: vi.fn<EmailSender>(async (): Promise<void> => {}),
    rateLimit: vi.fn<RateLimiter>(async (): Promise<boolean> => true),
  }),
);

vi.mock("@/features/contact/services", (): object => ({
  getEmailSender: (): Mock<EmailSender> => sendEmail,
  getRateLimiter: (): Mock<RateLimiter> => rateLimit,
}));

import * as route from "@/app/api/contact/route";

const body: ContactInput & { website: string } = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  message: "Hello, I would like to talk about a project.",
  website: "",
};

function post(
  payload: unknown,
  headers: Record<string, string> = {},
): Promise<Response> {
  return route.POST(
    new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: typeof payload === "string" ? payload : JSON.stringify(payload),
    }),
  );
}

beforeEach((): void => {
  sendEmail.mockClear();
  rateLimit.mockReset();
  rateLimit.mockResolvedValue(true);
});

describe("POST /api/contact", (): void => {
  it("answers 200 and sends the email", async (): Promise<void> => {
    const response: Response = await post(body);
    expect(response.status).toBe(OK_STATUS);
    const result: ContactResponse = await response.json();
    expect(result).toEqual({ ok: true });
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });

  it("answers 400 for invalid JSON", async (): Promise<void> => {
    const response: Response = await post("{ not json");
    expect(response.status).toBe(BAD_REQUEST_STATUS);
  });

  it("answers 400 with the field errors for invalid data", async (): Promise<void> => {
    const response: Response = await post({ ...body, email: "nope" });
    expect(response.status).toBe(BAD_REQUEST_STATUS);
    const result: { fieldErrors: FieldErrors } = await response.json();
    expect(result.fieldErrors.email).toEqual(["email_invalid"]);
  });

  it("answers 429 when the limiter says no, using the forwarded IP", async (): Promise<void> => {
    rateLimit.mockResolvedValue(false);
    const response: Response = await post(body, {
      "x-forwarded-for": "203.0.113.7",
    });
    expect(response.status).toBe(TOO_MANY_REQUESTS_STATUS);
    expect(rateLimit).toHaveBeenCalledWith("203.0.113.7");
  });

  it("accepts POST only", (): void => {
    expect("GET" in route).toBe(false);
  });
});
