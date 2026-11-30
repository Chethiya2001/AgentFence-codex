import "server-only";
import { db } from "@/server/database/client";
import { createApiSecret, hashApiSecret } from "@/server/api-access/secret";

export async function createClientCredential(organizationId: string, name: string) {
  const secret = createApiSecret();
  const created = await db.$transaction(async (tx) => {
    const agent = await tx.agent.create({ data: { organizationId, name, permissions: ["documents:read"] } });
    const credential = await tx.agentCredential.create({ data: { agentId: agent.id, secretHash: hashApiSecret(secret) } });
    await tx.policy.upsert({ where: { organizationId_slug: { organizationId, slug: "client-public-document-read" } }, update: {}, create: { organizationId, slug: "client-public-document-read", name: "Allow client public document reads", priority: 10, effect: "ALLOW", toolId: "read_internal_document", classification: "PUBLIC", requiredPermission: "documents:read" } });
    await tx.auditEvent.create({ data: { organizationId, event: "CREDENTIAL_CREATED", detail: `Created credential for agent ${agent.id}`, metadata: { agentId: agent.id, credentialId: credential.id } } });
    return { agentId: agent.id, credentialId: credential.id };
  });
  return { ...created, secret };
}

export async function revokeClientCredential(organizationId: string, credentialId: string) {
  const changed = await db.agentCredential.updateMany({ where: { id: credentialId, revokedAt: null, agent: { organizationId } }, data: { revokedAt: new Date() } });
  if (changed.count !== 1) return false;
  await db.auditEvent.create({ data: { organizationId, event: "CREDENTIAL_REVOKED", detail: `Revoked credential ${credentialId}`, metadata: { credentialId } } });
  return true;
}
