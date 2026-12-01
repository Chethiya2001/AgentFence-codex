import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "@/server/database/client";
import { Prisma } from "@/server/database/generated/client";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import type { CurrentUser } from "@/server/auth/session";

export type Role = "ADMIN" | "CLIENT";
type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const FORBIDDEN = { ok: false, error: "Only administrators can manage users." } as const;
const NOT_FOUND = { ok: false, error: "That user no longer exists in your organization." } as const;
const LAST_ADMIN = { ok: false, error: "Your organization must keep at least one administrator." } as const;

/** Random temporary password that always satisfies the signup rules (letter + number). */
function temporaryPassword() {
  for (;;) {
    const candidate = randomBytes(12).toString("base64url");
    if (/[a-zA-Z]/.test(candidate) && /[0-9]/.test(candidate)) return candidate;
  }
}

async function audit(tx: Prisma.TransactionClient, actor: CurrentUser, event: string, detail: string, metadata: Record<string, string>) {
  await tx.auditEvent.create({ data: { organizationId: actor.organizationId, event, detail, metadata: { actorId: actor.id, ...metadata } } });
}

/** Everyone in the actor's organization with their most recent sign-in. Visible to all members; changes are admin-only. */
export async function listUsers(actor: CurrentUser) {
  return db.user.findMany({
    where: { organizationId: actor.organizationId },
    select: { id: true, name: true, email: true, role: true, createdAt: true, sessions: { select: { createdAt: true }, orderBy: { createdAt: "desc" }, take: 1 } },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
  });
}

export async function createUser(actor: CurrentUser, input: { name: string; email: string; role: Role }): Promise<Result<{ password: string }>> {
  if (actor.role !== "ADMIN") return FORBIDDEN;
  const password = temporaryPassword();
  try {
    await db.$transaction(async (tx) => {
      const user = await tx.user.create({ data: { ...input, organizationId: actor.organizationId, passwordHash: await hashPassword(password) } });
      await audit(tx, actor, "USER_CREATED", `Added ${input.email} as ${input.role === "ADMIN" ? "admin" : "member"}`, { userId: user.id });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return { ok: false, error: "An account with this email already exists." };
    throw error;
  }
  return { ok: true, password };
}

/** Edits another user's (or your own) name and email. Admin only; emails stay globally unique. */
export async function updateUser(actor: CurrentUser, userId: string, input: { name: string; email: string }): Promise<Result> {
  if (actor.role !== "ADMIN") return FORBIDDEN;
  try {
    return await db.$transaction(async (tx) => {
      const target = await tx.user.findFirst({ where: { id: userId, organizationId: actor.organizationId }, select: { id: true, email: true, name: true } });
      if (!target) return NOT_FOUND;
      if (target.email === input.email && target.name === input.name) return { ok: true };
      await tx.user.update({ where: { id: target.id }, data: input });
      const changes = [target.name !== input.name && "name", target.email !== input.email && `email (${target.email} → ${input.email})`].filter(Boolean).join(" and ");
      await audit(tx, actor, "USER_UPDATED", `Updated ${changes} for ${input.email}`, { userId: target.id });
      return { ok: true };
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return { ok: false, error: "Another account already uses this email." };
    throw error;
  }
}

export async function changeRole(actor: CurrentUser, userId: string, role: Role): Promise<Result> {
  if (actor.role !== "ADMIN") return FORBIDDEN;
  return db.$transaction(async (tx) => {
    const target = await tx.user.findFirst({ where: { id: userId, organizationId: actor.organizationId }, select: { id: true, email: true, role: true } });
    if (!target) return NOT_FOUND;
    if (target.role === role) return { ok: true };
    if (target.role === "ADMIN" && (await tx.user.count({ where: { organizationId: actor.organizationId, role: "ADMIN" } })) <= 1) return LAST_ADMIN;
    await tx.user.update({ where: { id: target.id }, data: { role } });
    await audit(tx, actor, "USER_ROLE_CHANGED", `${target.email} is now ${role === "ADMIN" ? "an admin" : "a member"}`, { userId: target.id, role });
    return { ok: true };
  }, { isolationLevel: "Serializable" });
}

export async function removeUser(actor: CurrentUser, userId: string): Promise<Result> {
  if (actor.role !== "ADMIN") return FORBIDDEN;
  if (userId === actor.id) return { ok: false, error: "You can’t remove your own account." };
  return db.$transaction(async (tx) => {
    const target = await tx.user.findFirst({ where: { id: userId, organizationId: actor.organizationId }, select: { id: true, email: true, role: true } });
    if (!target) return NOT_FOUND;
    if (target.role === "ADMIN" && (await tx.user.count({ where: { organizationId: actor.organizationId, role: "ADMIN" } })) <= 1) return LAST_ADMIN;
    // Sessions cascade; approvals keep their history with reviewerId set to null.
    await tx.user.delete({ where: { id: target.id } });
    await audit(tx, actor, "USER_REMOVED", `Removed ${target.email}`, { userId: target.id });
    return { ok: true };
  }, { isolationLevel: "Serializable" });
}

export async function resetPassword(actor: CurrentUser, userId: string): Promise<Result<{ password: string; email: string }>> {
  if (actor.role !== "ADMIN") return FORBIDDEN;
  if (userId === actor.id) return { ok: false, error: "Change your own password from Settings." };
  const password = temporaryPassword();
  const passwordHash = await hashPassword(password);
  return db.$transaction(async (tx) => {
    const target = await tx.user.findFirst({ where: { id: userId, organizationId: actor.organizationId }, select: { id: true, email: true } });
    if (!target) return NOT_FOUND;
    await tx.user.update({ where: { id: target.id }, data: { passwordHash } });
    await tx.session.deleteMany({ where: { userId: target.id } });
    await audit(tx, actor, "USER_PASSWORD_RESET", `Reset password for ${target.email}`, { userId: target.id });
    return { ok: true, password, email: target.email };
  });
}

export async function updateProfile(actor: CurrentUser, name: string): Promise<Result> {
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: actor.id }, data: { name } });
    await audit(tx, actor, "USER_PROFILE_UPDATED", `Updated profile name for ${actor.email}`, { userId: actor.id });
  });
  return { ok: true };
}

export async function changePassword(actor: CurrentUser, current: string, next: string): Promise<Result> {
  const user = await db.user.findUnique({ where: { id: actor.id }, select: { passwordHash: true } });
  if (!user || !(await verifyPassword(current, user.passwordHash))) return { ok: false, error: "Your current password is incorrect." };
  const passwordHash = await hashPassword(next);
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: actor.id }, data: { passwordHash } });
    await audit(tx, actor, "USER_PASSWORD_CHANGED", `${actor.email} changed their password`, { userId: actor.id });
  });
  return { ok: true };
}

export async function renameOrganization(actor: CurrentUser, name: string): Promise<Result> {
  await db.$transaction(async (tx) => {
    await tx.organization.update({ where: { id: actor.organizationId }, data: { name } });
    await audit(tx, actor, "ORGANIZATION_RENAMED", `Organization renamed to ${name}`, {});
  });
  return { ok: true };
}
