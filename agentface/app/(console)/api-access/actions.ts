"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import {
  createClientCredential,
  deleteClientCredential,
  revealClientCredential,
  revokeClientCredential,
} from "@/server/api-access/keys";
import { MissingEncryptionKeyError } from "@/server/api-access/secret";

export type ApiKeyState = { error?: string; secret?: string; agentName?: string };
export type KeyActionResult = { ok: true; secret?: string } | { ok: false; error: string };

const createSchema = z.object({
  agentId: z.string().cuid().optional(),
  name: z.string().trim().min(2).max(80).optional(),
  expiry: z.enum(["never", "30d", "90d"]).default("never"),
});
const credentialId = z.string().cuid();

function refresh() {
  revalidatePath("/api-access");
  revalidatePath("/agents");
  revalidatePath("/overview");
}

function expiryToDate(expiry: "never" | "30d" | "90d"): Date | null {
  if (expiry === "never") return null;
  const days = expiry === "30d" ? 30 : 90;
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

export async function createApiKey(_state: ApiKeyState, formData: FormData): Promise<ApiKeyState> {
  const rawAgentId = String(formData.get("agentId") ?? "").trim();
  const rawName = String(formData.get("name") ?? "").trim();
  const parsed = createSchema.safeParse({
    agentId: rawAgentId || undefined,
    name: rawName || undefined,
    expiry: formData.get("expiry") || "never",
  });
  if (!parsed.success) {
    return { error: "Enter a valid agent name (2–80 characters) or select an existing agent." };
  }
  if (!parsed.data.agentId && !parsed.data.name) {
    return { error: "Enter an agent name between 2 and 80 characters." };
  }

  const user = await requireUser("/api-access");
  try {
    const credential = await createClientCredential(
      user.organizationId,
      parsed.data.name ?? "Agent",
      {
        agentId: parsed.data.agentId,
        expiresAt: expiryToDate(parsed.data.expiry),
      },
    );
    refresh();
    revalidatePath("/policies");
    revalidatePath("/audit");
    return { secret: credential.secret, agentName: parsed.data.name ?? "selected agent" };
  } catch (error) {
    if (error instanceof MissingEncryptionKeyError) {
      return { error: "Key storage isn’t configured on the server (API_KEY_ENCRYPTION_KEY is missing). Ask your operator to set it." };
    }
    throw error;
  }
}

/** Any signed-in member of the organization may reveal an active key. */
export async function revealApiKey(id: string): Promise<KeyActionResult> {
  const parsed = credentialId.safeParse(id);
  if (!parsed.success) return { ok: false, error: "Invalid key." };
  const user = await requireUser("/api-access");
  const result = await revealClientCredential(user.organizationId, parsed.data, user.id);
  if (result.ok) revalidatePath("/audit");
  return result;
}

export async function revokeApiKey(id: string): Promise<KeyActionResult> {
  const parsed = credentialId.safeParse(id);
  if (!parsed.success) return { ok: false, error: "Invalid key." };
  const user = await requireUser("/api-access");
  const changed = await revokeClientCredential(user.organizationId, parsed.data);
  refresh();
  return changed ? { ok: true } : { ok: false, error: "This key is already revoked or no longer exists." };
}

export async function deleteApiKey(id: string): Promise<KeyActionResult> {
  const parsed = credentialId.safeParse(id);
  if (!parsed.success) return { ok: false, error: "Invalid key." };
  const user = await requireUser("/api-access");
  const deleted = await deleteClientCredential(user.organizationId, parsed.data, user.id);
  refresh();
  return deleted ? { ok: true } : { ok: false, error: "This key no longer exists." };
}
