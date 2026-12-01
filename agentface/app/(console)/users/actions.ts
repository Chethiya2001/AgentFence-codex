"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import { changeRole, createUser, removeUser, resetPassword, updateUser } from "@/server/users/service";

export type AddUserState = { error?: string; fieldErrors?: Partial<Record<"name" | "email" | "role", string[]>>; created?: { email: string; password: string } };
export type RowActionState = { error?: string; password?: string; email?: string } | undefined;

const addSchema = z.object({
  name: z.string().trim().min(2, { error: "Name must be at least 2 characters." }).max(100),
  email: z.email({ error: "Enter a valid email." }).trim().toLowerCase(),
  role: z.enum(["ADMIN", "CLIENT"], { error: "Choose a role." }),
});
const idSchema = z.string().cuid();

export async function addUserAction(_state: AddUserState, formData: FormData): Promise<AddUserState> {
  const actor = await requireUser("/users");
  const parsed = addSchema.safeParse({ name: formData.get("name"), email: formData.get("email"), role: formData.get("role") });
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const result = await createUser(actor, parsed.data);
  if (!result.ok) return { error: result.error };
  revalidatePath("/users");
  return { created: { email: parsed.data.email, password: result.password } };
}

export type EditUserState = { ok?: boolean; error?: string; fieldErrors?: Partial<Record<"name" | "email", string[]>> } | undefined;
const editSchema = addSchema.pick({ name: true, email: true });

export async function editUserAction(_state: EditUserState, formData: FormData): Promise<EditUserState> {
  const actor = await requireUser("/users");
  const userId = idSchema.safeParse(formData.get("userId"));
  if (!userId.success) return { error: "Invalid request. Refresh and try again." };
  const parsed = editSchema.safeParse({ name: formData.get("name"), email: formData.get("email") });
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const result = await updateUser(actor, userId.data, parsed.data);
  if (!result.ok) return { error: result.error };
  revalidatePath("/users");
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Handles role change, password reset and removal for one row. */
export async function userRowAction(_state: RowActionState, formData: FormData): Promise<RowActionState> {
  const actor = await requireUser("/users");
  const userId = idSchema.safeParse(formData.get("userId"));
  const intent = z.enum(["make-admin", "make-member", "reset-password", "remove"]).safeParse(formData.get("intent"));
  if (!userId.success || !intent.success) return { error: "Invalid request. Refresh and try again." };

  if (intent.data === "reset-password") {
    const result = await resetPassword(actor, userId.data);
    revalidatePath("/users");
    return result.ok ? { password: result.password, email: result.email } : { error: result.error };
  }

  const result = intent.data === "remove" ? await removeUser(actor, userId.data) : await changeRole(actor, userId.data, intent.data === "make-admin" ? "ADMIN" : "CLIENT");
  revalidatePath("/users");
  revalidatePath("/", "layout");
  return result.ok ? undefined : { error: result.error };
}
