import { evaluate } from "@/server/gateway/service";
import { clientIpFromHeaders, gatewayRateLimiter } from "@/server/security/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ip = clientIpFromHeaders(request.headers);
  const limit = gatewayRateLimiter.check(`gateway:evaluate:${ip}`);
  if (!limit.allowed) {
    return Response.json(
      { error: "rate_limit_exceeded", retryAfterSeconds: limit.retryAfterSeconds },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }
  const body: unknown = await request.json().catch(() => null);
  const result = await evaluate(body, request.headers.get("authorization"));
  return Response.json(result.body, { status: result.status });
}
