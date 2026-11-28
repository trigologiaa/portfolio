import type { ZodSafeParseResult } from "zod";
import { buildEmailMessage, type EmailMessage } from "./email-message";
import {
  type ContactInput,
  contactSchema,
  type FieldErrors,
  fieldErrorsFrom,
} from "./schema";

export interface ContactDeps {
  ip: string;
  rateLimit: (ip: string) => Promise<boolean>;
  sendEmail: (message: EmailMessage) => Promise<void>;
}
export interface ContactResult {
  status: number;
  body: ContactResponse;
}

export type ContactResponse =
  | { ok: true }
  | { ok: false; error: "invalid"; fieldErrors: FieldErrors }
  | { ok: false; error: "rate_limited" }
  | { ok: false; error: "delivery_failed" };

export async function handleContact(
  input: unknown,
  deps: ContactDeps,
): Promise<ContactResult> {
  if (typeof input !== "object" || input === null) {
    return {
      status: 400,
      body: {
        ok: false,
        error: "invalid",
        fieldErrors: {},
      },
    };
  }
  const raw: Record<string, unknown> = input as Record<string, unknown>;
  const locale: string = raw.locale === "es" ? "es" : "en";
  if (typeof raw.website === "string" && raw.website.trim() !== "") {
    return {
      status: 200,
      body: {
        ok: true,
      },
    };
  }
  const parsed: ZodSafeParseResult<ContactInput> = contactSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: 400,
      body: {
        ok: false,
        error: "invalid",
        fieldErrors: fieldErrorsFrom(parsed.error),
      },
    };
  }
  if (!(await deps.rateLimit(deps.ip))) {
    return {
      status: 429,
      body: {
        ok: false,
        error: "rate_limited",
      },
    };
  }
  try {
    await deps.sendEmail(buildEmailMessage(parsed.data, locale));
  } catch (error) {
    console.error(
      "[contact] could not send the email:",
      error instanceof Error ? error.name : "unknown",
    );
    return {
      status: 502,
      body: {
        ok: false,
        error: "delivery_failed",
      },
    };
  }
  return {
    status: 200,
    body: {
      ok: true,
    },
  };
}
