import { getSessionUser } from "@/lib/auth";
import { isGoogleOAuthConfigured } from "@/lib/google-oauth";
import { jsonOk } from "@/lib/http";

export async function GET() {
  const user = await getSessionUser();
  return jsonOk({
    user,
    googleAuthEnabled: isGoogleOAuthConfigured(),
    demoModeEnabled: process.env.DEMO_MODE !== "false",
  });
}
