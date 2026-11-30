import { createHash } from "node:crypto";
import { z } from "zod";

export const gatewayRequestSchema = z.object({
  toolId: z.enum(["read_internal_document", "query_customer_database", "send_external_email"]),
  arguments: z.record(z.string(), z.unknown()),
  idempotencyKey: z.string().min(8).max(128),
});

export type GatewayRequest = z.infer<typeof gatewayRequestSchema>;

function stable(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, child]) => [key, stable(child)]),
    );
  }
  return value;
}

export function normalizeArguments(arguments_: Record<string, unknown>): Record<string, unknown> {
  return stable(arguments_) as Record<string, unknown>;
}

export function argumentHash(arguments_: Record<string, unknown>): string {
  return createHash("sha256").update(JSON.stringify(normalizeArguments(arguments_))).digest("hex");
}
