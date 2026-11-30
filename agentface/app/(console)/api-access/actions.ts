"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import { createClientCredential, deleteClientCredential, revealClientCredential, revokeClientCredential } from "@/server/api-access/keys";
import { MissingEncryptionKeyError } from "@/server/api-access/secret";

export type ApiKeyState = { error?: string; secret?: string; agentName?: string };
export type KeyActionResult = { ok: true; secret?: string } | { ok: false; error: string };

const agentSchema = z.object({ name: z.string().trim().min(2).max(80) });
const credentialId = z.string().cuid();

function refresh() {
  revalidatePath("/api-access");
  revalidatePath("/agents");
  revalidatePath("/overview");
}

export async function createApiKey(_state: ApiKeyState, formData: FormData): Promise<ApiKeyState> {
  const parsed = agentSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: "Enter an agent name between 2 and 80 characters." };
  const user = await requireUser("/api-access");
  if (user.role !== "ADMIN") return { error: "Only administrators can create API keys." };
  try {
    const credential = await createClientCredential(user.organizationId, parsed.data.name);
    refresh();
    revalidatePath("/policies");
    return { secret: credential.secret, agentName: parsed.data.name };
  } catch (error) {
    if (error instanceof MissingEncryptionKeyError) return { error: "Key storage isn’t configured on the server (API_KEY_ENCRYPTION_KEY is missing). Ask your operator to set it." };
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
  if (user.role !== "ADMIN") return { ok: false, error: "Only administrators can revoke API keys." };
  const changed = await revokeClientCredential(user.organizationId, parsed.data);
  refresh();
  return changed ? { ok: true } : { ok: false, error: "This key is already revoked or no longer exists." };
}

export async function deleteApiKey(id: string): Promise<KeyActionResult> {
  const parsed = credentialId.safeParse(id);
  if (!parsed.success) return { ok: false, error: "Invalid key." };
  const user = await requireUser("/api-access");
  if (user.role !== "ADMIN") return { ok: false, error: "Only administrators can delete API keys." };
  const deleted = await deleteClientCredential(user.organizationId, parsed.data, user.id);
  refresh();
  return deleted ? { ok: true } : { ok: false, error: "This key no longer exists." };
}
