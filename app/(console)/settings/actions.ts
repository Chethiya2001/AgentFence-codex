"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser, revokeOtherSessions } from "@/server/auth/session";
import { changePassword, renameOrganization, updateProfile } from "@/server/users/service";

export type FormState = { ok?: string; error?: string; fieldErrors?: Record<string, string[] | undefined> } | undefined;

const nameSchema = z.string().trim().min(2, { error: "Must be at least 2 characters." }).max(100, { error: "Must be at most 100 characters." });
const passwordSchema = z
  .object({
    current: z.string().min(1, { error: "Enter your current password." }),
    password: z.string().min(8, { error: "At least 8 characters." }).max(128).regex(/[a-zA-Z]/, { error: "At least one letter." }).regex(/[0-9]/, { error: "At least one number." }),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], error: "Passwords do not match." })
  .refine((d) => d.password !== d.current, { path: ["password"], error: "Choose a password different from your current one." });

export async function updateProfileAction(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/settings");
  const parsed = nameSchema.safeParse(formData.get("name"));
  if (!parsed.success) return { fieldErrors: { name: parsed.error.issues.map((i) => i.message) } };
  await updateProfile(user, parsed.data);
  revalidatePath("/", "layout");
  return { ok: "Profile updated." };
}

export async function changePasswordAction(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/settings");
  const parsed = passwordSchema.safeParse({ current: formData.get("current"), password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const result = await changePassword(user, parsed.data.current, parsed.data.password);
  if (!result.ok) return { fieldErrors: { current: [result.error] } };
  const ended = await revokeOtherSessions(user.id);
  return { ok: ended ? `Password changed. ${ended} other session${ended === 1 ? " was" : "s were"} signed out.` : "Password changed." };
}

export async function revokeSessionsAction(): Promise<FormState> {
  const user = await requireUser("/settings");
  const ended = await revokeOtherSessions(user.id);
  revalidatePath("/settings");
  return { ok: ended ? `Signed out of ${ended} other session${ended === 1 ? "" : "s"}.` : "No other active sessions." };
}

export async function renameOrganizationAction(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/settings");
  const parsed = nameSchema.safeParse(formData.get("organization"));
  if (!parsed.success) return { fieldErrors: { organization: parsed.error.issues.map((i) => i.message) } };
  const result = await renameOrganization(user, parsed.data);
  if (!result.ok) return { error: result.error };
  revalidatePath("/", "layout");
  return { ok: "Organization renamed." };
}
