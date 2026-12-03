import { withApiSession } from "@/lib/api";
import { getReport } from "@/services/sales.service";
import { reportSchema } from "@/validators/sales";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const query = reportSchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    return Response.json({ data: await getReport(session.user.id, query) });
  });
}
