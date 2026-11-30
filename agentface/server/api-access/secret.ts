import { createHash, randomBytes } from "node:crypto";

export function createApiSecret() {
  return `af_live_${randomBytes(32).toString("base64url")}`;
}

export function hashApiSecret(secret: string) {
  return createHash("sha256").update(JSON.stringify(secret)).digest("hex");
}
