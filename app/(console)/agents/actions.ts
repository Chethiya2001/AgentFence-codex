"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import { setAgentStatus, updateAgentPermissions } from "@/server/agents/service";
import { AVAILABLE_PERMISSIONS } from "@/server/gateway/contracts";

export type AgentPermissionsState = { ok?: boolean; error?: string };

const idSchema = z.string().cuid();
const permissionsSchema = z.array(z.enum(AVAILABLE_PERMISSIONS));

function refresh() {
  revalidatePath("/agents");
  revalidatePath("/api-access");
  revalidatePath("/overview");
  revalidatePath("/audit");
}

export async function toggleAgentStatusAction(
  agentId: string,
  nextStatus: "ACTIVE" | "INACTIVE",
): Promise<{ ok: boolean; error?: string }> {
  const parsedId = idSchema.safeParse(agentId);
  const parsedStatus = z.enum(["ACTIVE", "INACTIVE"]).safeParse(nextStatus);
  if (!parsedId.success || !parsedStatus.success) return { ok: false, error: "Invalid request." };
  const user = await requireUser("/agents");
  const result = await setAgentStatus(user, parsedId.data, parsedStatus.data);
  refresh();
  return result;
}

export async function updateAgentPermissionsAction(
  _state: AgentPermissionsState,
  formData: FormData,
): Promise<AgentPermissionsState> {
  const user = await requireUser("/agents");
  const parsedId = idSchema.safeParse(formData.get("agentId"));
  const parsedPerms = permissionsSchema.safeParse(formData.getAll("permissions"));
  if (!parsedId.success || !parsedPerms.success) return { error: "Invalid permissions." };
  const result = await updateAgentPermissions(user, parsedId.data, parsedPerms.data);
  if (!result.ok) return { error: result.error };
  refresh();
  return { ok: true };
}
