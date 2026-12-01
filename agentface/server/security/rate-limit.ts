export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

type Entry = {
  count: number;
  resetAt: number;
};

/**
 * In-memory fixed-window rate limiter for single-instance protection.
 * Note: serverless multi-instance deployments require a shared store for global limits.
 */
export function createRateLimiter(options: {
  max: number;
  windowMs: number;
  maxEntries?: number;
  now?: () => number;
}) {
  const max = Math.max(1, options.max);
  const windowMs = Math.max(1000, options.windowMs);
  const maxEntries = options.maxEntries ?? 10_000;
  const now = options.now ?? (() => Date.now());
  const buckets = new Map<string, Entry>();

  function pruneExpired(timestamp: number) {
    if (buckets.size < maxEntries) return;
    for (const [key, entry] of buckets) {
      if (entry.resetAt <= timestamp) buckets.delete(key);
    }
    while (buckets.size >= maxEntries) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey === undefined) break;
      buckets.delete(oldestKey);
    }
  }

  function check(key: string): RateLimitResult {
    const timestamp = now();
    const existing = buckets.get(key);
    if (!existing || existing.resetAt <= timestamp) {
      pruneExpired(timestamp);
      buckets.set(key, { count: 1, resetAt: timestamp + windowMs });
      return {
        allowed: true,
        remaining: max - 1,
        retryAfterSeconds: Math.ceil(windowMs / 1000),
      };
    }

    if (existing.count >= max) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - timestamp) / 1000)),
      };
    }

    existing.count += 1;
    return {
      allowed: true,
      remaining: Math.max(0, max - existing.count),
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - timestamp) / 1000)),
    };
  }

  function reset() {
    buckets.clear();
  }

  return { check, reset };
}

export function clientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip")?.trim() || "unknown";
}

export const authRateLimiter = createRateLimiter({ max: 15, windowMs: 60_000 });
export const gatewayRateLimiter = createRateLimiter({ max: 120, windowMs: 60_000 });
