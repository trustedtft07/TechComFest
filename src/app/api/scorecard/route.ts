import { jsonOk } from "@/lib/http";
import { getAgencyScorecard } from "@/lib/program-service";

export async function GET() {
  return jsonOk({ scorecard: await getAgencyScorecard() });
}
