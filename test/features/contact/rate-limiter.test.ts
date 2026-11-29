import { describe, expect, it, type Mock, type MockInstance, vi } from "vitest";
import { createRateLimiter } from "@/features/contact/rate-limiter";

type Limit = Parameters<typeof createRateLimiter>[0]["limit"];

describe("createRateLimiter", (): void => {
  it("allows the request while the quota is not exhausted", async (): Promise<void> => {
    const limit: Mock<Limit> = vi
      .fn<Limit>()
      .mockResolvedValue({ success: true });
    expect(await createRateLimiter({ limit })("203.0.113.7")).toBe(true);
    expect(limit).toHaveBeenCalledWith("203.0.113.7");
  });

  it("blocks the request once the quota is exhausted", async (): Promise<void> => {
    const limit: Mock<Limit> = vi
      .fn<Limit>()
      .mockResolvedValue({ success: false });
    expect(await createRateLimiter({ limit })("203.0.113.7")).toBe(false);
  });

  it("lets the message through if the limiter service is down (and says so)", async (): Promise<void> => {
    const warn: MockInstance<typeof console.warn> = vi
      .spyOn(console, "warn")
      .mockImplementation((): void => {});
    const limit: Mock<Limit> = vi
      .fn<Limit>()
      .mockRejectedValue(new Error("redis down"));
    expect(await createRateLimiter({ limit })("203.0.113.7")).toBe(true);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
