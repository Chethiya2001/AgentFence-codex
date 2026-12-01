"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/database/client";
import { AVAILABLE_PERMISSIONS, TOOL_IDS } from "@/server/gateway/contracts";
import { createPolicy, deletePolicy, togglePolicy } from "@/server/policies/service";
import { evaluatePolicies, type Policy, type PolicyResult, type TrustedContext } from "@/server/policy-engine";

export type PolicyFormState = {
  ok?: string;
  error?: string;
  fieldErrors?: Partial<Record<"name" | "slug" | "effect" | "priority", string[]>>;
};

export type SimulateState = {
  error?: string;
  result?: PolicyResult;
};

const createSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug must be at least 2 characters.")
    .max(64)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens only."),
  effect: z.enum(["ALLOW", "DENY", "REQUIRE_APPROVAL"]),
  priority: z.coerce.number().int().min(-1000).max(1000),
  toolId: z.enum(["", ...TOOL_IDS]).optional(),
  classification: z.enum(["", "PUBLIC", "INTERNAL", "CONFIDENTIAL"]).optional(),
  destination: z.enum(["", "INTERNAL", "EXTERNAL"]).optional(),
  requiredPermission: z.enum(["", ...AVAILABLE_PERMISSIONS]).optional(),
});

const policyIdSchema = z.string().cuid();

function refresh() {
  revalidatePath("/policies");
  revalidatePath("/overview");
  revalidatePath("/audit");
}

export async function createPolicyAction(
  _state: PolicyFormState,
  formData: FormData,
): Promise<PolicyFormState> {
  const user = await requireUser("/policies");
  const parsed = createSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    effect: formData.get("effect"),
    priority: formData.get("priority") || 10,
    toolId: formData.get("toolId") || "",
    classification: formData.get("classification") || "",
    destination: formData.get("destination") || "",
    requiredPermission: formData.get("requiredPermission") || "",
  });
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const result = await createPolicy(user, {
    name: parsed.data.name,
    slug: parsed.data.slug,
    effect: parsed.data.effect,
    priority: parsed.data.priority,
    toolId: parsed.data.toolId || undefined,
    classification: parsed.data.classification || undefined,
    destination: parsed.data.destination || undefined,
    requiredPermission: parsed.data.requiredPermission || undefined,
  });
  if (!result.ok) return { error: result.error };
  refresh();
  return { ok: `Created policy "${parsed.data.name}".` };
}

export async function togglePolicyAction(policyId: string): Promise<{ ok: boolean; error?: string }> {
  const parsed = policyIdSchema.safeParse(policyId);
  if (!parsed.success) return { ok: false, error: "Invalid policy." };
  const user = await requireUser("/policies");
  const result = await togglePolicy(user, parsed.data);
  refresh();
  return result;
}

export async function deletePolicyAction(policyId: string): Promise<{ ok: boolean; error?: string }> {
  const parsed = policyIdSchema.safeParse(policyId);
  if (!parsed.success) return { ok: false, error: "Invalid policy." };
  const user = await requireUser("/policies");
  const result = await deletePolicy(user, parsed.data);
  refresh();
  return result;
}

const simulateSchema = z.object({
  toolId: z.enum(TOOL_IDS),
  classification: z.enum(["PUBLIC", "INTERNAL", "CONFIDENTIAL"]),
  destination: z.enum(["INTERNAL", "EXTERNAL"]),
  permissions: z.array(z.enum(AVAILABLE_PERMISSIONS)),
});

export async function simulatePolicyAction(
  _state: SimulateState,
  formData: FormData,
): Promise<SimulateState> {
  const user = await requireUser("/policies");
  const parsed = simulateSchema.safeParse({
    toolId: formData.get("toolId"),
    classification: formData.get("classification"),
    destination: formData.get("destination"),
    permissions: formData.getAll("permissions"),
  });
  if (!parsed.success) return { error: "Select a valid tool, classification, and destination." };

  const rows = await db.policy.findMany({
    where: { organizationId: user.organizationId, enabled: true },
  });
  const policies: Policy[] = rows.map((p) => ({
    id: p.slug,
    version: p.version,
    priority: p.priority,
    effect: p.effect,
    name: p.name,
    enabled: p.enabled,
    toolId: p.toolId ?? undefined,
    classification: p.classification ?? undefined,
    destination: p.destination ?? undefined,
    requiredPermission: p.requiredPermission ?? undefined,
  }));

  const context: TrustedContext = {
    organizationId: user.organizationId,
    agentId: "simulator-preview",
    toolId: parsed.data.toolId,
    classification: parsed.data.classification,
    destination: parsed.data.destination,
    permissions: parsed.data.permissions,
  };

  return { result: evaluatePolicies(context, policies) };
}
