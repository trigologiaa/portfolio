import { type APIResponse, expect, type Route, test } from "@playwright/test";
import type { ContactResponse } from "@/features/contact/handle-contact";
import type { ContactInput, FieldErrors } from "@/features/contact/schema";

const OK_STATUS: number = 200;
const BAD_REQUEST_STATUS: number = 400;
const METHOD_NOT_ALLOWED_STATUS: number = 405;

const valid: ContactInput = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  message: "Hello, I would like to talk about a project.",
};

test("a valid message shows the thanks and clears the form", async ({
  page,
}): Promise<void> => {
  await page.goto("/en#contact");
  await page.getByLabel("Name", { exact: true }).fill(valid.name);
  await page.getByLabel("Email", { exact: true }).last().fill(valid.email);
  await page.getByLabel("Message", { exact: true }).fill(valid.message);
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Thanks!" }),
  ).toBeVisible();
  await expect(page.getByLabel("Message", { exact: true })).toHaveValue("");
});

test("an incomplete message shows the errors and does not reach the server", async ({
  page,
}): Promise<void> => {
  let reached: boolean = false;
  await page.route("**/api/contact", async (route: Route): Promise<void> => {
    reached = true;
    await route.continue();
  });
  await page.goto("/en#contact");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(
    page.getByText("Please enter at least 2 characters."),
  ).toBeVisible();
  await expect(
    page.getByText("Please enter a valid email address."),
  ).toBeVisible();
  expect(reached).toBe(false);
});

test("the form is translated", async ({ page }): Promise<void> => {
  await page.goto("/es#contact");
  await expect(
    page.getByRole("button", { name: "Enviar mensaje" }),
  ).toBeVisible();
});

test("the API rejects invalid data with 400 and field errors", async ({
  request,
}): Promise<void> => {
  const response: APIResponse = await request.post("/api/contact", {
    data: { ...valid, email: "nope", message: "x" },
  });
  expect(response.status()).toBe(BAD_REQUEST_STATUS);
  const body: { fieldErrors: FieldErrors } = await response.json();
  expect(body.fieldErrors.email).toEqual(["email_invalid"]);
  expect(body.fieldErrors.message).toEqual(["message_short"]);
});

test("the API pretends to accept a message that fills the hidden field", async ({
  request,
}): Promise<void> => {
  const response: APIResponse = await request.post("/api/contact", {
    data: { ...valid, website: "https://spam.example" },
  });
  expect(response.status()).toBe(OK_STATUS);
  const body: ContactResponse = await response.json();
  expect(body).toEqual({ ok: true });
});

test("the API only accepts POST", async ({ request }): Promise<void> => {
  const response: APIResponse = await request.get("/api/contact");
  expect(response.status()).toBe(METHOD_NOT_ALLOWED_STATUS);
});
