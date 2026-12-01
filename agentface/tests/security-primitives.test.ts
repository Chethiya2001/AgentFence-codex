import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { hashPassword, verifyPassword } from "../server/auth/password";
import {
  decryptApiSecret,
  encryptApiSecret,
  maskApiSecret,
  MissingEncryptionKeyError,
} from "../server/api-access/secret";
import { checkHealth } from "../server/health";
import { clientIpFromHeaders, createRateLimiter } from "../server/security/rate-limit";

test("password hashing verifies matching passwords and rejects invalid ones", async () => {
  const hashed = await hashPassword("CorrectHorse99");
  assert.match(hashed, /^scrypt\$[a-f0-9]+\$[a-f0-9]+$/);
  assert.equal(await verifyPassword("CorrectHorse99", hashed), true);
  assert.equal(await verifyPassword("WrongPassword99", hashed), false);
  assert.equal(await verifyPassword("CorrectHorse99", "invalid-format"), false);
});

test("API secret encryption round-trips, masks, and rejects tampering or missing key", () => {
  const previousKey = process.env.API_KEY_ENCRYPTION_KEY;
  try {
    delete process.env.API_KEY_ENCRYPTION_KEY;
    assert.throws(() => encryptApiSecret("af_live_test"), MissingEncryptionKeyError);

    process.env.API_KEY_ENCRYPTION_KEY = randomBytes(32).toString("base64");
    const secret = "af_live_exampleSecretToken1234";
    const encrypted = encryptApiSecret(secret);
    assert.ok(encrypted.startsWith("v1."));
    assert.equal(decryptApiSecret(encrypted), secret);
    assert.equal(maskApiSecret(secret), "af_live_…1234");

    const parts = encrypted.split(".");
    parts[3] = `${parts[3].slice(0, -1)}${parts[3].endsWith("A") ? "B" : "A"}`;
    assert.throws(() => decryptApiSecret(parts.join(".")));
  } finally {
    if (previousKey === undefined) delete process.env.API_KEY_ENCRYPTION_KEY;
    else process.env.API_KEY_ENCRYPTION_KEY = previousKey;
  }
});

test("rate limiter blocks after max requests and recovers after window", () => {
  let time = 10_000;
  const limiter = createRateLimiter({ max: 2, windowMs: 5_000, now: () => time });

  assert.equal(limiter.check("ip-1").allowed, true);
  assert.equal(limiter.check("ip-1").allowed, true);
  const blocked = limiter.check("ip-1");
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSeconds, 5);

  time += 5_001;
  assert.equal(limiter.check("ip-1").allowed, true);

  const headers = new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" });
  assert.equal(clientIpFromHeaders(headers), "203.0.113.9");
});

test("health check returns 200 when database responds and 503 when unavailable", async () => {
  const okResponse = await checkHealth(async () => [{ "?column?": 1 }]);
  assert.equal(okResponse.status, 200);
  const okBody = (await okResponse.json()) as { status: string; database: string };
  assert.equal(okBody.status, "ok");
  assert.equal(okBody.database, "ok");

  const failResponse = await checkHealth(async () => {
    throw new Error("connection refused");
  });
  assert.equal(failResponse.status, 503);
  const failBody = (await failResponse.json()) as { status: string; database: string };
  assert.equal(failBody.status, "degraded");
  assert.equal(failBody.database, "unavailable");
});
