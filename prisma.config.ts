import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Prisma 7 no longer auto-loads .env; use Node's built-in loader (Vercel injects env vars directly).
if (existsSync(".env")) process.loadEnvFile(".env");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations need a session-capable connection (direct or Supabase session pooler).
    // The app itself uses DATABASE_URL (transaction pooler) via server/database/client.ts.
    // Left undefined when neither is set so `prisma generate` still works without a database.
    url: process.env.DIRECT_URL || process.env.DATABASE_URL,
  },
});
