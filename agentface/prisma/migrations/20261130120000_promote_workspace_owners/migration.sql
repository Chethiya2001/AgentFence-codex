-- Data migration: signup previously created workspace owners as CLIENT, leaving
-- organizations without any administrator. Promote the earliest user of every
-- organization that has no ADMIN.
UPDATE "User" u
SET "role" = 'ADMIN'
WHERE u."id" IN (
  SELECT DISTINCT ON (o."organizationId") o."id"
  FROM "User" o
  WHERE NOT EXISTS (
    SELECT 1 FROM "User" a WHERE a."organizationId" = o."organizationId" AND a."role" = 'ADMIN'
  )
  ORDER BY o."organizationId", o."createdAt" ASC, o."id" ASC
);
