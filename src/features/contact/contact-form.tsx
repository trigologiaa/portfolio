"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  type AriaAttributes,
  type ChangeEvent,
  type Dispatch,
  type JSX,
  type SetStateAction,
  type SubmitEvent,
  useState,
  useSyncExternalStore,
} from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  type ContactField,
  type ContactInput,
  contactSchema,
  type ErrorCode,
  type FieldErrors,
  fieldErrorsFrom,
} from "./schema";

type Status = "idle" | "sending" | "success" | "rate_limited" | "failed";
type ContactValues = ContactInput & { website: string };
type FieldElement = HTMLInputElement | HTMLTextAreaElement;
type FieldChangeHandler = (event: ChangeEvent<FieldElement>) => void;
type FieldAriaProps = Pick<AriaAttributes, "aria-invalid" | "aria-describedby">;

interface ContactFormProps {
  email: string;
}

interface ErrorMessageProps {
  field: ContactField;
  code: ErrorCode | undefined;
}

interface InvalidResponseBody {
  fieldErrors?: FieldErrors;
}

const MESSAGE_ROWS: number = 6;
const BAD_REQUEST_STATUS: number = 400;
const TOO_MANY_REQUESTS_STATUS: number = 429;

const emptyValues: ContactValues = {
  name: "",
  email: "",
  message: "",
  website: "",
};

function subscribeToNothing(): () => void {
  return (): undefined => undefined;
}

function getClientSnapshot(): boolean {
  return true;
}

function getServerSnapshot(): boolean {
  return false;
}

function errorId(field: ContactField): string {
  return `contact-${field}-error`;
}

function ErrorMessage({ field, code }: ErrorMessageProps): JSX.Element | null {
  const errorText: ReturnType<typeof useTranslations<"ContactForm.errors">> =
    useTranslations("ContactForm.errors");
  if (!code) {
    return null;
  }
  return (
    <p id={errorId(field)} className="text-sm text-destructive">
      {errorText(code)}
    </p>
  );
}

export function ContactForm({ email }: ContactFormProps): JSX.Element {
  const t: ReturnType<typeof useTranslations<"ContactForm">> =
    useTranslations("ContactForm");
  const locale: string = useLocale();
  const isHydrated: boolean = useSyncExternalStore(
    subscribeToNothing,
    getClientSnapshot,
    getServerSnapshot,
  );
  const [values, setValues]: [
    ContactValues,
    Dispatch<SetStateAction<ContactValues>>,
  ] = useState<ContactValues>(emptyValues);
  const [errors, setErrors]: [
    FieldErrors,
    Dispatch<SetStateAction<FieldErrors>>,
  ] = useState<FieldErrors>({});
  const [status, setStatus]: [Status, Dispatch<SetStateAction<Status>>] =
    useState<Status>("idle");
  function handleChange(field: keyof ContactValues): FieldChangeHandler {
    return (event: ChangeEvent<FieldElement>): void => {
      const { value }: FieldElement = event.target;
      setValues(
        (current: ContactValues): ContactValues => ({
          ...current,
          [field]: value,
        }),
      );
    };
  }
  function fieldProps(field: ContactField): FieldAriaProps {
    const hasError: boolean = Boolean(errors[field]?.length);
    return {
      "aria-invalid": hasError ? true : undefined,
      "aria-describedby": hasError ? errorId(field) : undefined,
    };
  }
  async function handleSubmit(
    event: SubmitEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (status === "sending") {
      return;
    }
    const parsed: ReturnType<typeof contactSchema.safeParse> =
      contactSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrorsFrom(parsed.error));
      return;
    }
    setErrors({});
    setStatus("sending");
    try {
      const response: Response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ...values, locale }),
      });
      if (response.ok) {
        setValues(emptyValues);
        setStatus("success");
      } else if (response.status === TOO_MANY_REQUESTS_STATUS) {
        setStatus("rate_limited");
      } else if (response.status === BAD_REQUEST_STATUS) {
        const data: InvalidResponseBody = await response.json();
        setErrors(data.fieldErrors ?? {});
        setStatus("idle");
      } else {
        setStatus("failed");
      }
    } catch {
      setStatus("failed");
    }
  }
  return (
    <form
      onSubmit={handleSubmit}
      aria-labelledby="contact-form-title"
      noValidate
      className="max-w-xl space-y-5"
    >
      <h3 id="contact-form-title" className="text-xl font-semibold">
        {t("title")}
      </h3>
      <fieldset disabled={!isHydrated} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="contact-name">{t("name")}</Label>
          <Input
            id="contact-name"
            name="name"
            autoComplete="name"
            value={values.name}
            onChange={handleChange("name")}
            {...fieldProps("name")}
          />
          <ErrorMessage field="name" code={errors.name?.[0]} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="contact-email">{t("email")}</Label>
          <Input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={handleChange("email")}
            {...fieldProps("email")}
          />
          <ErrorMessage field="email" code={errors.email?.[0]} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="contact-message">{t("message")}</Label>
          <Textarea
            id="contact-message"
            name="message"
            rows={MESSAGE_ROWS}
            value={values.message}
            onChange={handleChange("message")}
            {...fieldProps("message")}
          />
          <ErrorMessage field="message" code={errors.message?.[0]} />
        </div>
        <div
          aria-hidden="true"
          className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
        >
          <Label htmlFor="contact-website">{t("honeypot")}</Label>
          <Input
            id="contact-website"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={values.website}
            onChange={handleChange("website")}
          />
        </div>
        <Button type="submit" disabled={status === "sending"}>
          {status === "sending" ? t("sending") : t("send")}
        </Button>
        <output className="block text-sm">
          {status === "success" && t("success")}
        </output>
        {(status === "rate_limited" || status === "failed") && (
          <p role="alert" className="text-sm text-destructive">
            {status === "rate_limited"
              ? t("rateLimited")
              : t("failed", { email })}
          </p>
        )}
      </fieldset>
    </form>
  );
}
