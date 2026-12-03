import { withApiSession } from "@/lib/api";
import { listChannels } from "@/services/sales.service";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async () => {
    return Response.json({ data: await listChannels() });
  });
}
