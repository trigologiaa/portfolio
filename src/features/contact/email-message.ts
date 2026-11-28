import type { ContactInput } from "./schema";

export interface EmailMessage {
  subject: string;
  text: string;
  replyTo: string;
}

function sanitizeHeaderText(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

export function buildEmailMessage(
  input: ContactInput,
  locale: string,
): EmailMessage {
  return {
    subject: `Portfolio contact: ${sanitizeHeaderText(input.name)}`,
    replyTo: input.email,
    text: [
      `From: ${sanitizeHeaderText(input.name)} <${input.email}>`,
      `Site language: ${locale}`,
      "",
      input.message,
    ].join("\n"),
  };
}
