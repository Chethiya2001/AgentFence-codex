"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/server/database/client";
import { Prisma } from "@/server/database/generated/client";
import { hashPassword } from "@/server/auth/password";
import { createSession } from "@/server/auth/session";
import { authRateLimiter, clientIpFromHeaders } from "@/server/security/rate-limit";

export type SignupState =
  | { errors?: Partial<Record<"name" | "email" | "organization" | "password" | "confirm", string[]>>; message?: string; values?: { name: string; email: string; organization: string } }
  | undefined;

const schema = z
  .object({
    name: z.string().trim().min(2, { error: "Name must be at least 2 characters." }).max(100),
    email: z.email({ error: "Enter a valid email." }).trim().toLowerCase(),
    organization: z.string().trim().min(2, { error: "Organization must be at least 2 characters." }).max(100),
    password: z
      .string()
      .min(8, { error: "At least 8 characters." })
      .max(128, { error: "At most 128 characters." })
      .regex(/[a-zA-Z]/, { error: "At least one letter." })
      .regex(/[0-9]/, { error: "At least one number." }),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], error: "Passwords do not match." });

const str = (v: FormDataEntryValue | null) => (typeof v === "string" ? v : "");

export async function signup(_state: SignupState, formData: FormData): Promise<SignupState> {
  const raw = { name: str(formData.get("name")), email: str(formData.get("email")), organization: str(formData.get("organization")), password: str(formData.get("password")), confirm: str(formData.get("confirm")) };
  const values = { name: raw.name, email: raw.email, organization: raw.organization };
  const ip = clientIpFromHeaders(await headers());
  const limit = authRateLimiter.check(`signup:${ip}`);
  if (!limit.allowed) {
    return { message: `Too many signup attempts. Try again in ${limit.retryAfterSeconds}s.`, values };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };

  const { name, email, organization, password } = parsed.data;
  if (await db.user.findUnique({ where: { email }, select: { id: true } })) {
    return { errors: { email: ["An account with this email already exists."] }, values };
  }

  let userId: string;
  try {
    // The person who creates a workspace administers it, and receives safe default policies.
    const created = await db.organization.create({
      data: {
        name: organization,
        users: { create: { name, email, passwordHash: await hashPassword(password), role: "ADMIN" } },
        policies: {
          create: [
            {
              slug: "deny-confidential-external",
              priority: 100,
              effect: "DENY",
              classification: "CONFIDENTIAL",
              destination: "EXTERNAL",
              name: "Block confidential external transfer",
            },
            {
              slug: "approval-external-email",
              priority: 50,
              effect: "REQUIRE_APPROVAL",
              toolId: "send_external_email",
              destination: "EXTERNAL",
              name: "Review external email",
            },
          ],
        },
      },
      select: { users: { select: { id: true } } },
    });
    userId = created.users[0].id;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { errors: { email: ["An account with this email already exists."] }, values };
    }
    throw error;
  }

  await createSession(userId);
  redirect("/overview");
}
