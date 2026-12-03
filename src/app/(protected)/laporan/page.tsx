import type { Metadata } from "next";
import { ReportClient } from "@/components/reports/report-client";
import { jakartaToday, monthStart } from "@/lib/date-range";
import { requireSession } from "@/lib/session";
import { getReport } from "@/services/sales.service";

export const metadata: Metadata = { title: "Laporan" };
export const dynamic = "force-dynamic";

export default async function LaporanPage() {
  const { user } = await requireSession();
  const range = { from: monthStart(jakartaToday()), to: jakartaToday() };
  const report = await getReport(user.id, range);
  return <ReportClient initialReport={report} initialRange={range} />;
}
