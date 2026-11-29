import { z } from "zod";

const MIN_NAME_LENGTH: number = 2;
const MAX_NAME_LENGTH: number = 80;
const MIN_MESSAGE_LENGTH: number = 10;
const MAX_MESSAGE_LENGTH: number = 2000;

export const contactSchema: z.ZodObject<{
  name: z.ZodString;
  email: z.ZodEmail;
  message: z.ZodString;
}> = z.object({
  name: z
    .string("name_short")
    .trim()
    .min(MIN_NAME_LENGTH, "name_short")
    .max(MAX_NAME_LENGTH, "name_long"),
  email: z.email("email_invalid").trim(),
  message: z
    .string("message_short")
    .trim()
    .min(MIN_MESSAGE_LENGTH, "message_short")
    .max(MAX_MESSAGE_LENGTH, "message_long"),
});

export type ContactInput = z.output<typeof contactSchema>;
export type ErrorCode =
  | "name_short"
  | "name_long"
  | "email_invalid"
  | "message_short"
  | "message_long";
export type ContactField = keyof ContactInput;
export type FieldErrors = Partial<Record<ContactField, ErrorCode[]>>;

export function fieldErrorsFrom(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field: ContactField | undefined = issue.path[0] as
      | ContactField
      | undefined;
    if (!field) {
      continue;
    }
    const codes: ErrorCode[] = errors[field] ?? [];
    codes.push(issue.message as ErrorCode);
    errors[field] = codes;
  }
  return errors;
}
