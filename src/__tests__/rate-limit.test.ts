import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, clearRateLimitBuckets } from "@/lib/rate-limit";

describe("Rate limiter", () => {
  beforeEach(() => {
    clearRateLimitBuckets();
  });

  it("allows requests up to the configured limit and blocks overflow", () => {
    const key = "login:127.0.0.1";
    const first = checkRateLimit(key, 3, 60_000);
    const second = checkRateLimit(key, 3, 60_000);
    const third = checkRateLimit(key, 3, 60_000);
    const fourth = checkRateLimit(key, 3, 60_000);

    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(2);
    expect(second.allowed).toBe(true);
    expect(third.allowed).toBe(true);
    expect(third.remaining).toBe(0);
    expect(fourth.allowed).toBe(false);
    expect(fourth.retryAfterSeconds).toBeGreaterThan(0);
  });
});
