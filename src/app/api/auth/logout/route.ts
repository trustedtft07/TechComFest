import { clearSessionCookie } from "@/lib/auth";
import { assertSameOrigin, jsonOk } from "@/lib/http";

export async function POST(request: Request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  await clearSessionCookie();
  return jsonOk({ ok: true });
}
