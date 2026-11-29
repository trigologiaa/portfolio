// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  vi,
} from "vitest";
import { ContactForm } from "@/features/contact/contact-form";
import { renderWithProviders } from "../../render-with-providers";

const OK_STATUS: number = 200;
const BAD_REQUEST_STATUS: number = 400;
const TOO_MANY_REQUESTS_STATUS: number = 429;
const BAD_GATEWAY_STATUS: number = 502;

const fetchMock: Mock<typeof fetch> = vi.fn<typeof fetch>();

beforeEach((): void => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach((): void => {
  vi.unstubAllGlobals();
});

function okResponse(): Response {
  return new Response(JSON.stringify({ ok: true }), { status: OK_STATUS });
}

function reply(status: number, body: unknown = { ok: true }): void {
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));
}

async function fillIn(user: UserEvent): Promise<void> {
  await user.type(screen.getByLabelText("Name"), "Ada Lovelace");
  await user.type(screen.getByLabelText("Email"), "ada@example.com");
  await user.type(
    screen.getByLabelText("Message"),
    "Hello, I would like to talk about a project.",
  );
}

describe("ContactForm: sending", (): void => {
  it("sends the data as JSON, shows the thanks and clears the form", async (): Promise<void> => {
    fetchMock.mockResolvedValue(okResponse());
    const user: UserEvent = userEvent.setup();
    renderWithProviders(<ContactForm email="me@example.com" />);
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(
      await screen.findByText(/Thanks! Your message was sent/),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const call: Parameters<typeof fetch> | undefined = fetchMock.mock.calls[0];
    expect(call?.[0]).toBe("/api/contact");
    expect(call?.[1]?.method).toBe("POST");
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({
      name: "Ada Lovelace",
      email: "ada@example.com",
      message: "Hello, I would like to talk about a project.",
      website: "",
      locale: "en",
    });
    expect(screen.getByLabelText("Name")).toHaveValue("");
    expect(screen.getByLabelText("Message")).toHaveValue("");
  });

  it("disables the button while sending so it cannot be sent twice", async (): Promise<void> => {
    const pending: PromiseWithResolvers<Response> =
      Promise.withResolvers<Response>();
    fetchMock.mockReturnValue(pending.promise);
    const user: UserEvent = userEvent.setup();
    renderWithProviders(<ContactForm email="me@example.com" />);
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: "Send message" }));
    const sending: HTMLElement = await screen.findByRole("button", {
      name: "Sending…",
    });
    expect(sending).toBeDisabled();
    pending.resolve(okResponse());
    await screen.findByText(/Thanks! Your message was sent/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("ContactForm: validation", (): void => {
  it("shows the errors next to each field and does not call the server", async (): Promise<void> => {
    const user: UserEvent = userEvent.setup();
    renderWithProviders(<ContactForm email="me@example.com" />);
    await user.type(screen.getByLabelText("Email"), "nope");
    await user.type(screen.getByLabelText("Message"), "short");
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(fetchMock).not.toHaveBeenCalled();
    const email: HTMLElement = screen.getByLabelText("Email");
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAccessibleDescription(
      "Please enter a valid email address.",
    );
    expect(screen.getByLabelText("Message")).toHaveAccessibleDescription(
      "Please write at least 10 characters.",
    );
    expect(screen.getByLabelText("Name")).toHaveAccessibleDescription(
      "Please enter at least 2 characters.",
    );
  });

  it("does not mark valid fields as invalid", async (): Promise<void> => {
    const user: UserEvent = userEvent.setup();
    renderWithProviders(<ContactForm email="me@example.com" />);
    await user.type(screen.getByLabelText("Name"), "Ada Lovelace");
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(screen.getByLabelText("Name")).not.toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("translates the errors", async (): Promise<void> => {
    const user: UserEvent = userEvent.setup();
    renderWithProviders(<ContactForm email="me@example.com" />, {
      locale: "es",
    });
    await user.click(screen.getByRole("button", { name: "Enviar mensaje" }));
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
      "Ingresá un email válido.",
    );
  });

  it("clears the errors after a successful correction", async (): Promise<void> => {
    fetchMock.mockResolvedValue(okResponse());
    const user: UserEvent = userEvent.setup();
    renderWithProviders(<ContactForm email="me@example.com" />);
    await user.click(screen.getByRole("button", { name: "Send message" }));
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: "Send message" }));
    await screen.findByText(/Thanks! Your message was sent/);
    expect(screen.getByLabelText("Name")).not.toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });
});

describe("ContactForm: when sending does not work", (): void => {
  it("explains the limit and keeps what the person wrote", async (): Promise<void> => {
    reply(TOO_MANY_REQUESTS_STATUS, { ok: false, error: "rate_limited" });
    const user: UserEvent = userEvent.setup();
    renderWithProviders(<ContactForm email="me@example.com" />);
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Too many messages, please try again later or use the email above.",
    );
    expect(screen.getByLabelText("Message")).toHaveValue(
      "Hello, I would like to talk about a project.",
    );
  });

  it("shows the direct email when the provider fails, and keeps the text", async (): Promise<void> => {
    reply(BAD_GATEWAY_STATUS, { ok: false, error: "delivery_failed" });
    const user: UserEvent = userEvent.setup();
    renderWithProviders(<ContactForm email="me@example.com" />);
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "write to me directly at me@example.com",
    );
    expect(screen.getByLabelText("Name")).toHaveValue("Ada Lovelace");
  });

  it("handles a network failure the same way", async (): Promise<void> => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const user: UserEvent = userEvent.setup();
    renderWithProviders(<ContactForm email="me@example.com" />);
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "me@example.com",
    );
    expect(screen.getByRole("button", { name: "Send message" })).toBeEnabled();
  });

  it("shows the field errors that the server reports", async (): Promise<void> => {
    reply(BAD_REQUEST_STATUS, {
      ok: false,
      error: "invalid",
      fieldErrors: { email: ["email_invalid"] },
    });
    const user: UserEvent = userEvent.setup();
    renderWithProviders(<ContactForm email="me@example.com" />);
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor((): void => {
      expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
        "Please enter a valid email address.",
      );
    });
  });

  it("includes the hidden field in the request, so a bot is caught by the server", async (): Promise<void> => {
    reply(OK_STATUS);
    const user: UserEvent = userEvent.setup();
    renderWithProviders(<ContactForm email="me@example.com" />);
    await fillIn(user);
    fireEvent.change(screen.getByLabelText("Leave this field empty"), {
      target: { value: "spam" },
    });
    await user.click(screen.getByRole("button", { name: "Send message" }));
    await screen.findByText(/Thanks! Your message was sent/);
    const call: Parameters<typeof fetch> | undefined = fetchMock.mock.calls[0];
    expect(JSON.parse(String(call?.[1]?.body)).website).toBe("spam");
  });

  it("can send again after a failure", async (): Promise<void> => {
    reply(BAD_GATEWAY_STATUS, { ok: false, error: "delivery_failed" });
    const user: UserEvent = userEvent.setup();
    renderWithProviders(<ContactForm email="me@example.com" />);
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: "Send message" }));
    await screen.findByRole("alert");
    reply(OK_STATUS);
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findByText(/Thanks!/)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
