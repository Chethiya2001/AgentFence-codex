"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/server/database/client";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { createSession, deleteSession } from "@/server/auth/session";
import { authRateLimiter, clientIpFromHeaders } from "@/server/security/rate-limit";

export type LoginState = { error?: string; email?: string } | undefined;

const schema = z.object({
  email: z.email({ error: "Enter a valid email." }).trim().toLowerCase(),
  password: z.string().min(1, { error: "Enter your password." }),
});

/** Only allow same-origin relative redirects. */
const safeNext = (value: FormDataEntryValue | null) =>
  typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : "/overview";

// Used to equalize timing when the email does not exist.
const dummyHash = hashPassword("timing-equalizer");

export async function login(_state: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = schema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  const email = typeof formData.get("email") === "string" ? String(formData.get("email")) : "";
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input.", email };

  const ip = clientIpFromHeaders(await headers());
  const limit = authRateLimiter.check(`login:${ip}:${parsed.data.email}`);
  if (!limit.allowed) {
    return { error: `Too many sign-in attempts. Try again in ${limit.retryAfterSeconds}s.`, email };
  }

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  const valid = await verifyPassword(parsed.data.password, user?.passwordHash ?? (await dummyHash));
  if (!user || !valid) return { error: "Invalid email or password.", email };

  await createSession(user.id);
  redirect(safeNext(formData.get("next")));
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
