import { db } from "@/server/database/client";
import { checkHealth } from "@/server/health";

export async function GET() {
  return checkHealth(() => db.$queryRawUnsafe("SELECT 1"));
}
