import { withApiSession } from "@/lib/api";
import { buildSalesReportCsv } from "@/lib/csv";
import { getReport } from "@/services/sales.service";
import { reportSchema } from "@/validators/sales";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const { from, to } = reportSchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    const report = await getReport(session.user.id, { from, to });
    const filename = `laporan-penjualan-raf-store-${from}_s.d.-${to}.csv`;

    return new Response(buildSalesReportCsv(report), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  });
}
