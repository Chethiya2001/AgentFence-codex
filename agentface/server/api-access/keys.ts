import "server-only";
import { db } from "@/server/database/client";
import { createApiSecret, decryptApiSecret, encryptApiSecret, hashApiSecret, maskApiSecret } from "@/server/api-access/secret";

export async function createClientCredential(
  organizationId: string,
  name: string,
  options?: { agentId?: string; expiresAt?: Date | null },
) {
  const secret = createApiSecret();
  const secretCiphertext = encryptApiSecret(secret); // throws before any write if the key is not configured
  const created = await db.$transaction(async (tx) => {
    let agentId = options?.agentId;
    if (agentId) {
      const existingAgent = await tx.agent.findFirst({
        where: { id: agentId, organizationId },
        select: { id: true },
      });
      if (!existingAgent) {
        throw new Error("Agent not found in organization.");
      }
    } else {
      const agent = await tx.agent.create({ data: { organizationId, name, permissions: ["documents:read"] } });
      agentId = agent.id;
      await tx.policy.upsert({
        where: { organizationId_slug: { organizationId, slug: "client-public-document-read" } },
        update: {},
        create: {
          organizationId,
          slug: "client-public-document-read",
          name: "Allow client public document reads",
          priority: 10,
          effect: "ALLOW",
          toolId: "read_internal_document",
          classification: "PUBLIC",
          requiredPermission: "documents:read",
        },
      });
    }

    const credential = await tx.agentCredential.create({
      data: {
        agentId,
        secretHash: hashApiSecret(secret),
        secretCiphertext,
        expiresAt: options?.expiresAt ?? null,
      },
    });
    await tx.auditEvent.create({
      data: {
        organizationId,
        event: "CREDENTIAL_CREATED",
        detail: `Created credential for agent ${agentId}`,
        metadata: { agentId, credentialId: credential.id, expiresAt: options?.expiresAt?.toISOString() ?? null },
      },
    });
    return { agentId, credentialId: credential.id };
  });
  return { ...created, secret };
}

export async function revokeClientCredential(organizationId: string, credentialId: string) {
  const changed = await db.agentCredential.updateMany({ where: { id: credentialId, revokedAt: null, agent: { organizationId } }, data: { revokedAt: new Date() } });
  if (changed.count !== 1) return false;
  await db.auditEvent.create({ data: { organizationId, event: "CREDENTIAL_REVOKED", detail: `Revoked credential ${credentialId}`, metadata: { credentialId } } });
  return true;
}

/** Permanently deletes a credential row. The agent and its request history are kept. */
export async function deleteClientCredential(organizationId: string, credentialId: string, actorId: string) {
  return db.$transaction(async (tx) => {
    const credential = await tx.agentCredential.findFirst({ where: { id: credentialId, agent: { organizationId } }, select: { id: true, agentId: true } });
    if (!credential) return false;
    await tx.agentCredential.delete({ where: { id: credential.id } });
    await tx.auditEvent.create({ data: { organizationId, event: "CREDENTIAL_DELETED", detail: `Deleted credential ${credential.id}`, metadata: { credentialId: credential.id, agentId: credential.agentId, actorId } } });
    return true;
  });
}

type RevealResult = { ok: true; secret: string } | { ok: false; error: string };

/** Decrypts an active credential for display. Every reveal is audited. */
export async function revealClientCredential(organizationId: string, credentialId: string, actorId: string): Promise<RevealResult> {
  const credential = await db.agentCredential.findFirst({
    where: { id: credentialId, agent: { organizationId } },
    select: { id: true, secretCiphertext: true, revokedAt: true, expiresAt: true },
  });
  if (!credential) return { ok: false, error: "This key no longer exists." };
  if (credential.revokedAt || (credential.expiresAt && credential.expiresAt <= new Date())) return { ok: false, error: "Revoked or expired keys can’t be revealed." };
  if (!credential.secretCiphertext) return { ok: false, error: "This key was created before keys could be revealed. Create a new key and revoke this one." };
  let secret: string;
  try {
    secret = decryptApiSecret(credential.secretCiphertext);
  } catch {
    return { ok: false, error: "The key could not be decrypted. Check API_KEY_ENCRYPTION_KEY on the server." };
  }
  await db.auditEvent.create({ data: { organizationId, event: "CREDENTIAL_REVEALED", detail: `Key ${credential.id} revealed`, metadata: { credentialId: credential.id, actorId } } });
  return { ok: true, secret };
}

/** Masked hint for display without exposing the key; null if it cannot be derived. */
export function credentialHint(secretCiphertext: string | null) {
  if (!secretCiphertext) return null;
  try {
    return maskApiSecret(decryptApiSecret(secretCiphertext));
  } catch {
    return null;
  }
}
