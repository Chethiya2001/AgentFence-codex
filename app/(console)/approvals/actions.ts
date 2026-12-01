"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import { decideApproval } from "@/server/approvals/service";

const schema = z.object({
  approvalId: z.string().cuid(),
  decision: z.enum(["APPROVED", "REJECTED"]),
});

export async function decideApprovalAction(formData: FormData) {
  const parsed = schema.safeParse({ approvalId: formData.get("approvalId"), decision: formData.get("decision") });
  if (!parsed.success) redirect("/approvals?error=invalid-request");
  const user = await requireUser("/approvals");
  const changed = await decideApproval(user, parsed.data.approvalId, parsed.data.decision);
  revalidatePath("/approvals");
  revalidatePath("/requests");
  revalidatePath("/audit");
  revalidatePath("/overview");
  redirect(changed ? "/approvals?updated=1" : "/approvals?error=unavailable");
}
