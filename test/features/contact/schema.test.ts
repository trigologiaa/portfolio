import { describe, expect, it } from "vitest";
import { contactSchema, fieldErrorsFrom } from "@/features/contact/schema";

const MAX_NAME_LENGTH: number = 80;
const MAX_MESSAGE_LENGTH: number = 2000;

const valid = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  message: "Hello, I would like to talk about a project.",
};

function errorsOf(input: unknown): ReturnType<typeof fieldErrorsFrom> {
  const result = contactSchema.safeParse(input);
  return result.success ? {} : fieldErrorsFrom(result.error);
}

describe("contactSchema", (): void => {
  it("accepts a valid message and trims the text fields", (): void => {
    const parsed = contactSchema.parse({
      name: "  Ada Lovelace  ",
      email: "ada@example.com",
      message: "  Hello, this is long enough.  ",
    });
    expect(parsed.name).toBe("Ada Lovelace");
    expect(parsed.message).toBe("Hello, this is long enough.");
  });

  it("limits the name between 2 and 80 characters", (): void => {
    expect(errorsOf({ ...valid, name: "A" })).toEqual({ name: ["name_short"] });
    expect(
      errorsOf({ ...valid, name: "x".repeat(MAX_NAME_LENGTH + 1) }),
    ).toEqual({
      name: ["name_long"],
    });
    expect(errorsOf({ ...valid, name: "x".repeat(MAX_NAME_LENGTH) })).toEqual(
      {},
    );
  });

  it("requires a valid email", (): void => {
    expect(errorsOf({ ...valid, email: "not-an-email" })).toEqual({
      email: ["email_invalid"],
    });
  });

  it("limits the message between 10 and 2000 characters", (): void => {
    expect(errorsOf({ ...valid, message: "short" })).toEqual({
      message: ["message_short"],
    });
    expect(
      errorsOf({ ...valid, message: "x".repeat(MAX_MESSAGE_LENGTH + 1) }),
    ).toEqual({
      message: ["message_long"],
    });
    expect(
      errorsOf({ ...valid, message: "x".repeat(MAX_MESSAGE_LENGTH) }),
    ).toEqual({});
  });

  it("counts a blank message as too short", (): void => {
    expect(errorsOf({ ...valid, message: "          " })).toEqual({
      message: ["message_short"],
    });
  });

  it("reports every invalid field at once", (): void => {
    expect(errorsOf({ name: "", email: "x", message: "" })).toEqual({
      name: ["name_short"],
      email: ["email_invalid"],
      message: ["message_short"],
    });
  });

  it("treats missing fields as invalid", (): void => {
    expect(Object.keys(errorsOf({}))).toEqual(["name", "email", "message"]);
  });
});
