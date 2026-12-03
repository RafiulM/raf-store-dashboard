import { withApiSession } from "@/lib/api";
import { defaultRange } from "@/lib/date-range";
import { getTrend } from "@/services/sales.service";
import { reportSchema } from "@/validators/sales";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const range = reportSchema.parse(
      params.from && params.to ? params : defaultRange(30),
    );
    const trend = await getTrend(session.user.id, range.from, range.to);
    return Response.json({ data: { trend, range } });
  });
}
