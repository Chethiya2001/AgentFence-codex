import { createHash } from "node:crypto";
import { z } from "zod";

export const TOOL_IDS = [
  "read_internal_document",
  "query_customer_database",
  "send_external_email",
] as const;

export type ToolId = (typeof TOOL_IDS)[number];

export const TOOL_DEFINITIONS: Record<ToolId, { requiredPermission: string; label: string; description: string }> = {
  read_internal_document: {
    requiredPermission: "documents:read",
    label: "Read internal document",
    description: "Returns a document from the internal knowledge base.",
  },
  query_customer_database: {
    requiredPermission: "customers:read",
    label: "Query customer database",
    description: "Looks up customer records. Classified as confidential.",
  },
  send_external_email: {
    requiredPermission: "email:send",
    label: "Send external email",
    description: "Queues an email to an external recipient (mock outbox).",
  },
};

export const AVAILABLE_PERMISSIONS = [
  "documents:read",
  "customers:read",
  "email:send",
] as const;

const readDocumentArgsSchema = z.object({
  documentId: z.string().trim().min(1, "documentId is required.").max(128),
});

const queryCustomerArgsSchema = z
  .object({
    customerId: z.string().trim().min(1).max(128).optional(),
    query: z.string().trim().min(1).max(256).optional(),
    limit: z.number().int().min(1).max(100).optional(),
  })
  .refine((value) => Boolean(value.customerId || value.query), {
    message: "Provide customerId or query.",
  });

const sendEmailArgsSchema = z.object({
  to: z.email("Valid recipient email is required.").trim().max(254),
  subject: z.string().trim().min(1, "subject is required.").max(200),
  body: z.string().trim().min(1, "body is required.").max(10_000),
});

export const toolArgumentSchemas: Record<ToolId, z.ZodTypeAny> = {
  read_internal_document: readDocumentArgsSchema,
  query_customer_database: queryCustomerArgsSchema,
  send_external_email: sendEmailArgsSchema,
};

export const gatewayRequestSchema = z
  .object({
    toolId: z.enum(TOOL_IDS),
    arguments: z.record(z.string(), z.unknown()),
    idempotencyKey: z.string().trim().min(8).max(128),
  })
  .superRefine((value, ctx) => {
    const result = toolArgumentSchemas[value.toolId].safeParse(value.arguments);
    if (!result.success) {
      for (const issue of result.error.issues) {
        ctx.addIssue({
          ...issue,
          path: ["arguments", ...issue.path],
        });
      }
    }
  });

export type GatewayRequest = z.infer<typeof gatewayRequestSchema>;

function stable(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, child]) => child !== undefined)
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
