import { describe, expect, it } from "vitest";
import { getClientIp } from "@/features/contact/client-ip";

const request: (headers: Record<string, string>) => Request = (
  headers: Record<string, string>,
): Request => new Request("http://localhost/api/contact", { headers });

describe("getClientIp", (): void => {
  it("uses the first address of x-forwarded-for", (): void => {
    expect(
      getClientIp(request({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" })),
    ).toBe("203.0.113.7");
  });

  it("falls back to x-real-ip", (): void => {
    expect(getClientIp(request({ "x-real-ip": "198.51.100.4" }))).toBe(
      "198.51.100.4",
    );
  });

  it("uses 'unknown' when the proxy sends nothing", (): void => {
    expect(getClientIp(request({}))).toBe("unknown");
  });
});
