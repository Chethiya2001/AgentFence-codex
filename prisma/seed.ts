import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../server/database/generated/client";
import { hashPassword } from "../server/auth/password";
import { encryptApiSecret } from "../server/api-access/secret";

if (existsSync(".env")) process.loadEnvFile(".env");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const sha256 = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

const ORG_ID = "org-acme";
const AGENT_ID = "agent-research";
const DEMO_AGENT_SECRET = process.env.DEMO_AGENT_SECRET ?? "af_demo_7ZrGm5CUhQpVYx9F";
const ADMIN_EMAIL = (process.env.SEED_ADMIN_EMAIL ?? "admin@agentfence.local").toLowerCase();
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe!2026";

async function main() {
  await db.organization.upsert({ where: { id: ORG_ID }, update: {}, create: { id: ORG_ID, name: "Acme Corp" } });

  const existingAdmin = await db.user.findUnique({ where: { email: ADMIN_EMAIL } });
  if (!existingAdmin) {
    await db.user.create({ data: { email: ADMIN_EMAIL, name: "Admin", role: "ADMIN", organizationId: ORG_ID, passwordHash: await hashPassword(ADMIN_PASSWORD) } });
    console.log(`Created admin user ${ADMIN_EMAIL} (password from SEED_ADMIN_PASSWORD or default).`);
  }

  await db.agent.upsert({
    where: { id: AGENT_ID },
    update: { permissions: ["documents:read", "customers:read", "email:send"] },
    create: { id: AGENT_ID, organizationId: ORG_ID, name: "Research Assistant", permissions: ["documents:read", "customers:read", "email:send"] },
  });
  const secretHash = sha256(DEMO_AGENT_SECRET);
  // Encrypted copy lets the demo key be copied from the console; skipped if no encryption key is configured.
  const secretCiphertext = process.env.API_KEY_ENCRYPTION_KEY ? encryptApiSecret(DEMO_AGENT_SECRET) : null;
  await db.agentCredential.upsert({ where: { secretHash }, update: secretCiphertext ? { secretCiphertext } : {}, create: { agentId: AGENT_ID, secretHash, secretCiphertext } });

  const policies = [
    { slug: "deny-confidential-external", priority: 100, effect: "DENY", classification: "CONFIDENTIAL", destination: "EXTERNAL", name: "Block confidential external transfer" },
    { slug: "approval-external-email", priority: 50, effect: "REQUIRE_APPROVAL", toolId: "send_external_email", destination: "EXTERNAL", name: "Review external email" },
    { slug: "allow-public-docs", priority: 10, effect: "ALLOW", toolId: "read_internal_document", classification: "PUBLIC", requiredPermission: "documents:read", name: "Read public documents" },
    { slug: "allow-customer-read", priority: 10, effect: "ALLOW", toolId: "query_customer_database", classification: "CONFIDENTIAL", requiredPermission: "customers:read", name: "Read customer records" },
  ] as const;
  for (const policy of policies) {
    await db.policy.upsert({
      where: { organizationId_slug: { organizationId: ORG_ID, slug: policy.slug } },
      update: {},
      create: { organizationId: ORG_ID, ...policy },
    });
  }
  console.log("Seed complete.");
}

main()
  .catch((error) => { console.error(error); process.exitCode = 1; })
  .finally(() => db.$disconnect());
