import { setSessionCookie, toSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  guardMutationRequest,
  jsonError,
  jsonOk,
  parseJsonBody,
} from "@/lib/http";
import { demoSwitchSchema } from "@/lib/validators";

const DEMO_EMAIL_BY_ROLE = {
  citizen: "warga@saksidana.simulasi",
  agency_admin: "opd@saksidana.simulasi",
  auditor: "auditor@saksidana.simulasi",
} as const;

export async function POST(request: Request) {
  if (process.env.DEMO_MODE === "false") {
    return jsonError("Mode demo dinonaktifkan pada server ini.", 403);
  }

  const blocked = guardMutationRequest(request, "demoSwitch");
  if (blocked) return blocked;

  const parsed = await parseJsonBody(request, demoSwitchSchema);
  if (!parsed.ok) return parsed.response;

  const preferredEmail = DEMO_EMAIL_BY_ROLE[parsed.data.role];
  const userRecord =
    (await prisma.user.findUnique({
      where: { email: preferredEmail },
      include: { agency: { select: { name: true } } },
    })) ??
    (await prisma.user.findFirst({
      where: { role: parsed.data.role },
      include: { agency: { select: { name: true } } },
      orderBy: { createdAt: "asc" },
    }));

  if (!userRecord) {
    return jsonError(
      "Akun demo belum tersedia. Jalankan seed database terlebih dahulu.",
      404
    );
  }

  const user = toSessionUser(userRecord);
  await setSessionCookie(user);
  return jsonOk({ user });
}
