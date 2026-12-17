import { clearSessionCookie } from "@/lib/auth";
import { guardMutationRequest, jsonOk } from "@/lib/http";

export async function POST(request: Request) {
  const blocked = guardMutationRequest(request, "demoSwitch");
  if (blocked) return blocked;

  await clearSessionCookie();
  return jsonOk({ ok: true });
}
