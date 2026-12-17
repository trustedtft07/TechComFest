import {
  DUMMY_BCRYPT_HASH,
  setSessionCookie,
  toSessionUser,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  enforceRateLimit,
  guardMutationRequest,
  jsonError,
  jsonOk,
  parseJsonBody,
} from "@/lib/http";
import { loginSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const blocked = guardMutationRequest(request, "authLogin");
  if (blocked) return blocked;

  const parsed = await parseJsonBody(request, loginSchema);
  if (!parsed.ok) return parsed.response;

  const normalizedEmail = parsed.data.email.toLowerCase();
  const accountBlocked = enforceRateLimit(
    request,
    "authLoginAccount",
    normalizedEmail
  );
  if (accountBlocked) return accountBlocked;

  const userRecord = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: { agency: { select: { name: true } } },
  });

  if (!userRecord || !userRecord.passwordHash) {
    await verifyPassword(parsed.data.password, DUMMY_BCRYPT_HASH);
    return jsonError("Email atau kata sandi tidak sesuai.", 401);
  }

  const valid = await verifyPassword(parsed.data.password, userRecord.passwordHash);
  if (!valid) {
    return jsonError("Email atau kata sandi tidak sesuai.", 401);
  }

  const user = toSessionUser(userRecord);
  await setSessionCookie(user);
  return jsonOk({ user });
}
