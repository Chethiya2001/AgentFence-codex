import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

export function createApiSecret() {
  return `af_live_${randomBytes(32).toString("base64url")}`;
}

/** Lookup hash used by the gateway to authenticate a key. */
export function hashApiSecret(secret: string) {
  return createHash("sha256").update(JSON.stringify(secret)).digest("hex");
}

export class MissingEncryptionKeyError extends Error {
  constructor() {
    super("API_KEY_ENCRYPTION_KEY is not set. Generate one with: node -e \"console.log(require('crypto').randomBytes(32).toString('base64'))\"");
  }
}

function encryptionKey(): Buffer {
  const raw = process.env.API_KEY_ENCRYPTION_KEY;
  if (!raw) throw new MissingEncryptionKeyError();
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("API_KEY_ENCRYPTION_KEY must be 32 bytes, base64-encoded.");
  return key;
}

/** AES-256-GCM. Format: v1.<iv>.<tag>.<ciphertext> (base64url). */
export function encryptApiSecret(secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return ["v1", iv, cipher.getAuthTag(), ciphertext].map((part) => (typeof part === "string" ? part : part.toString("base64url"))).join(".");
}

export function decryptApiSecret(payload: string): string {
  const [version, iv, tag, ciphertext] = payload.split(".");
  if (version !== "v1" || !iv || !tag || !ciphertext) throw new Error("Unrecognized key ciphertext.");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, "base64url")), decipher.final()]).toString("utf8");
}

/** Safe display form, e.g. af_live_…x9Qz */
export const maskApiSecret = (secret: string) => `${secret.slice(0, 8)}…${secret.slice(-4)}`;
