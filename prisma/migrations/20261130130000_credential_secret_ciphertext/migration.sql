-- Store an encrypted copy of each agent key so it can be revealed again.
ALTER TABLE "AgentCredential" ADD COLUMN "secretCiphertext" TEXT;
