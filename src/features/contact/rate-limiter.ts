import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const MAX_MESSAGES_PER_WINDOW: number = 3;

interface LimiterLike {
  limit: (key: string) => Promise<{ success: boolean }>;
}

export type RateLimiter = (ip: string) => Promise<boolean>;

export function createRateLimiter(limiter: LimiterLike): RateLimiter {
  return async (ip: string): Promise<boolean> => {
    try {
      const { success }: { success: boolean } = await limiter.limit(ip);
      return success;
    } catch (error: unknown) {
      console.warn(
        "[contact] rate limiter unavailable, letting the message through:",
        error instanceof Error ? error.name : "unknown",
      );
      return true;
    }
  };
}

export function createUpstashRateLimiter(
  env: Record<string, string | undefined> = process.env,
): RateLimiter {
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
    return async (): Promise<boolean> => true;
  }
  return createRateLimiter(
    new Ratelimit({
      redis: Redis.fromEnv(),
      limiter: Ratelimit.slidingWindow(MAX_MESSAGES_PER_WINDOW, "1 h"),
      prefix: "portfolio-contact",
    }),
  );
}
