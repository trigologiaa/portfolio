import { Resend } from "resend";
import type { EmailMessage } from "./email-message";

const REQUIRED_VARIABLES: string[] = [
  "RESEND_API_KEY",
  "CONTACT_TO_EMAIL",
  "CONTACT_FROM_EMAIL",
];

interface ResendLike {
  emails: {
    send: (payload: {
      from: string;
      to: string;
      replyTo: string;
      subject: string;
      text: string;
    }) => Promise<{ error: { message: string } | null }>;
  };
}

export interface EmailConfig {
  apiKey: string;
  to: string;
  from: string;
}

type Env = Record<string, string | undefined>;
export type EmailSender = (message: EmailMessage) => Promise<void>;

export type EmailConfigResult =
  | { ok: true; config: EmailConfig }
  | { ok: false; missing: string[] };

export function readEmailConfig(env: Env): EmailConfigResult {
  const apiKey: string | undefined = env.RESEND_API_KEY?.trim();
  const to: string | undefined = env.CONTACT_TO_EMAIL?.trim();
  const from: string | undefined = env.CONTACT_FROM_EMAIL?.trim();
  if (!(apiKey && to && from)) {
    const missing: string[] = REQUIRED_VARIABLES.filter(
      (name: string): boolean => !env[name]?.trim(),
    );
    return {
      ok: false,
      missing,
    };
  }
  return {
    ok: true,
    config: { apiKey, to, from },
  };
}

export function createResendSender(
  config: EmailConfig,
  client: ResendLike,
): EmailSender {
  return async (message: EmailMessage): Promise<void> => {
    const { error } = await client.emails.send({
      from: config.from,
      to: config.to,
      replyTo: message.replyTo,
      subject: message.subject,
      text: message.text,
    });
    if (error) {
      throw new Error(`Resend rejected the message: ${error.message}`);
    }
  };
}

export function createEmailSender(env: Env = process.env): EmailSender {
  if (env.CONTACT_DRY_RUN === "1") {
    return (message: EmailMessage): Promise<void> => {
      console.info(`[contact] dry run, not sent: ${message.subject}`);
      return Promise.resolve();
    };
  }
  const result = readEmailConfig(env);
  if (!result.ok) {
    return (): Promise<void> =>
      Promise.reject(
        new Error(
          `Missing environment variables: ${result.missing.join(", ")}`,
        ),
      );
  }
  return createResendSender(
    result.config,
    new Resend(result.config.apiKey) as unknown as ResendLike,
  );
}
