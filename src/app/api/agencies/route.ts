import { prisma } from "@/lib/db";
import { jsonOk } from "@/lib/http";

export async function GET() {
  const agencies = await prisma.agency.findMany({
    select: {
      id: true,
      name: true,
      region: true,
      agencyType: true,
    },
    orderBy: { name: "asc" },
  });

  return jsonOk({ agencies });
}
