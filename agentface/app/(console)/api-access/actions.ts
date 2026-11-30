"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import { createClientCredential, revokeClientCredential } from "@/server/api-access/keys";

export type ApiKeyState = { error?: string; secret?: string; agentName?: string };
const agentSchema = z.object({ name: z.string().trim().min(2).max(80) });
const credentialSchema = z.object({ credentialId: z.string().cuid() });

export async function createApiKey(_state: ApiKeyState, formData: FormData): Promise<ApiKeyState> {
  const parsed = agentSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: "Enter an agent name between 2 and 80 characters." };
  const user = await requireUser("/api-access");
  if (user.role !== "ADMIN") return { error: "Only administrators can create API keys." };
  const credential = await createClientCredential(user.organizationId, parsed.data.name);
  revalidatePath("/api-access");
  revalidatePath("/agents");
  revalidatePath("/policies");
  return { secret: credential.secret, agentName: parsed.data.name };
}

export async function revokeApiKey(formData: FormData) {
  const parsed = credentialSchema.safeParse({ credentialId: formData.get("credentialId") });
  if (!parsed.success) return;
  const user = await requireUser("/api-access");
  if (user.role !== "ADMIN") return;
  await revokeClientCredential(user.organizationId, parsed.data.credentialId);
  revalidatePath("/api-access");
  revalidatePath("/agents");
}
