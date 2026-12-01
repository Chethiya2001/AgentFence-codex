import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";

/**
 * Sends an already signed-in visitor to the console. Validates against the
 * database (not just the cookie), so a stale cookie can't cause a redirect loop.
 * Render inside <Suspense>.
 */
export async function RedirectIfSignedIn() {
  if (await getCurrentUser()) redirect("/overview");
  return null;
}
