import { db } from "@/server/database/client";
import { checkHealth } from "@/server/health";

export const runtime = "nodejs";

export async function GET() {
  return checkHealth(() => db.$queryRawUnsafe("SELECT 1"));
}
