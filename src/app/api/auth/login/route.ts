import { setSessionCookie, toSessionUser, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  guardMutationRequest,
  jsonError,
  jsonOk,
  parseJsonBody,
} from "@/lib/http";
import { loginSchema } from "@/lib/validators";

// Valid bcrypt hash of a fixed string used only to equalize timing when email is absent.
const DUMMY_BCRYPT_HASH =
  "$2b$10$CwTycUXWue0Thq9StjUM0uJ8dP4B5O8v7c4V8p.bI8m9r9H7lK5qW";

export async function POST(request: Request) {
  const blocked = guardMutationRequest(request, "authLogin");
  if (blocked) return blocked;

  const parsed = await parseJsonBody(request, loginSchema);
  if (!parsed.ok) return parsed.response;

  const userRecord = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
    include: { agency: { select: { name: true } } },
  });

  if (!userRecord) {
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
