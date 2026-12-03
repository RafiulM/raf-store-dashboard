import type { Metadata } from "next";
import Link from "next/link";
import {
  CalendarRange,
  Receipt,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { AutoRefresh } from "@/components/dashboard/auto-refresh";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { dashboardDates, defaultRange } from "@/lib/date-range";
import {
  channelTone,
  formatDateId,
  formatDateShort,
  formatRupiah,
  numberFormat,
} from "@/lib/format";
import { requireSession } from "@/lib/session";
import { getSummary, getTrend, listSales } from "@/services/sales.service";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

function delta(now: number, before: number) {
  if (!before) return { label: "0%", positive: true };
  const value = ((now - before) / before) * 100;
  return {
    label: `${value >= 0 ? "+" : ""}${value.toFixed(1).replace(".", ",")}%`,
    positive: value >= 0,
  };
}

function StatCard({
  label,
  value,
  sub,
  change,
  positive,
  icon: Icon,
  spark,
}: {
  label: string;
  value: string;
  sub: string;
  change: string;
  positive: boolean;
  icon: React.ComponentType<{ className?: string }>;
  spark: number[];
}) {
  const max = Math.max(...spark, 1);
  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <strong className="text-2xl font-bold tracking-tight tabular-nums whitespace-nowrap">
            {value}
          </strong>
          <span className="text-[11px] text-muted-foreground">{sub}</span>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            positive
              ? "bg-[#e6f7f0] text-[#0e9f6e]"
              : "bg-[#fdecf1] text-[#d92d5c]"
          }`}
        >
          {positive ? (
            <TrendingUp className="size-3" aria-hidden="true" />
          ) : (
            <TrendingDown className="size-3" aria-hidden="true" />
          )}
          {change}
        </span>
      </div>
      <div className="flex h-6 items-end gap-1" aria-hidden="true">
        {spark.map((item, index) => (
          <span
            key={index}
            className={`flex-1 rounded-sm ${
              index === spark.length - 1 ? "bg-primary" : "bg-primary/20"
            }`}
            style={{ height: `${Math.max(12, (item / max) * 100)}%` }}
          />
        ))}
      </div>
    </article>
  );
}

export default async function DashboardPage() {
  const { user } = await requireSession();
  const dates = dashboardDates();
  const range = defaultRange(30);
  const [summary, trend, recent] = await Promise.all([
    getSummary(user.id, dates),
    getTrend(user.id, range.from, range.to),
    listSales(user.id, { limit: 7, offset: 0 }),
  ]);

  const { totals, perChannel } = summary;
  const channelNames = perChannel.map((channel) => channel.name);
  const spark = trend.slice(-7).map((day) => day.total);
  const monthSpark = trend.slice(-15).map((day) => day.total);

  const shares = perChannel.map((channel, index) => {
    if (!totals.monthTotal) return { ...channel, share: 0 };
    const rounded = (value: number) =>
      Math.round((value / totals.monthTotal) * 100);
    const share =
      index === perChannel.length - 1
        ? 100 -
          perChannel
            .slice(0, -1)
            .reduce((sum, item) => sum + rounded(item.total), 0)
        : rounded(channel.total);
    return { ...channel, share };
  });

  const dateLabel = new Date(`${dates.today}T00:00:00Z`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            Ringkasan penjualan
          </span>
          <h1 className="text-3xl font-bold tracking-tight">Halo, {user.name} 👋</h1>
          <p className="text-sm text-muted-foreground">
            Semua penjualan dari tiga channel sudah terkumpul di sini.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AutoRefresh intervalSeconds={30} />
          <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-2 text-xs font-medium text-muted-foreground">
            <CalendarRange className="size-4" aria-hidden="true" />
            {dateLabel}
          </span>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Omzet hari ini"
          value={formatRupiah(totals.todayTotal)}
          sub={`${numberFormat.format(totals.todayCount)} transaksi hari ini`}
          change={delta(totals.todayTotal, totals.yesterdayTotal).label}
          positive={delta(totals.todayTotal, totals.yesterdayTotal).positive}
          icon={Wallet}
          spark={spark}
        />
        <StatCard
          label="Omzet bulan ini"
          value={formatRupiah(totals.monthTotal)}
          sub={`${formatDateShort(dates.monthStart)} – ${formatDateShort(dates.today)}`}
          change={delta(totals.monthTotal, totals.prevTotal).label}
          positive={delta(totals.monthTotal, totals.prevTotal).positive}
          icon={CalendarRange}
          spark={monthSpark}
        />
        <StatCard
          label="Transaksi hari ini"
          value={numberFormat.format(totals.todayCount)}
          sub={`Rata-rata ${
            totals.todayCount
              ? formatRupiah(totals.todayTotal / totals.todayCount)
              : formatRupiah(0)
          }`}
          change={delta(totals.todayCount, totals.yesterdayCount).label}
          positive={delta(totals.todayCount, totals.yesterdayCount).positive}
          icon={Receipt}
          spark={trend.slice(-7).map((day) => day.count)}
        />
        <StatCard
          label="Transaksi bulan ini"
          value={numberFormat.format(totals.monthCount)}
          sub={`Rata-rata ${
            totals.monthCount
              ? formatRupiah(totals.monthTotal / totals.monthCount)
              : formatRupiah(0)
          }`}
          change={delta(totals.monthCount, totals.prevCount).label}
          positive={delta(totals.monthCount, totals.prevCount).positive}
          icon={ShoppingBag}
          spark={trend.slice(-15).map((day) => day.count)}
        />
      </section>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <TrendChart
          initialTrend={trend}
          initialRange={range}
          channelNames={channelNames}
        />

        <section className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold tracking-tight">Per channel</h2>
              <p className="text-xs text-muted-foreground">Kontribusi omzet bulan ini</p>
            </div>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground whitespace-nowrap">
              {formatDateShort(dates.monthStart)} – {formatDateShort(dates.today)}
            </span>
          </div>

          <ul className="flex flex-col gap-4">
            {shares.map((channel) => {
              const tone = channelTone(channel.name);
              return (
                <li key={channel.id} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex min-w-0 items-center gap-2">
                      <span className="size-2 shrink-0 rounded-full" style={{ background: tone.dot }} />
                      <span className="truncate text-sm font-medium">{channel.name}</span>
                    </span>
                    <strong className="text-sm font-semibold tabular-nums whitespace-nowrap">
                      {formatRupiah(channel.total)}
                    </strong>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full"
                        style={{ width: `${channel.share}%`, background: tone.dot }}
                      />
                    </span>
                    <span className="text-[11px] tabular-nums whitespace-nowrap text-muted-foreground">
                      {numberFormat.format(channel.count)} trx · {channel.share}%
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-auto flex items-center justify-between gap-2 border-t pt-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] text-muted-foreground">Total bulan ini</span>
              <strong className="text-base font-bold tabular-nums">
                {formatRupiah(totals.monthTotal)}
              </strong>
            </div>
            <Link
              href="/laporan"
              className="rounded text-xs font-semibold text-primary hover:underline hover:underline-offset-4"
            >
              Lihat laporan →
            </Link>
          </div>
        </section>
      </div>

      <section className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Transaksi terbaru</h2>
            <p className="text-xs text-muted-foreground">
              Tujuh transaksi terakhir yang tercatat
            </p>
          </div>
          <Link
            href="/transaksi"
            className="text-xs font-semibold text-primary hover:underline hover:underline-offset-4"
          >
            Lihat semua transaksi →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse">
            <thead>
              <tr>
                {["Tanggal", "Produk", "Channel", "Qty", "Total"].map((head, index) => (
                  <th
                    key={head}
                    scope="col"
                    className={`border-b px-2 pb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground ${
                      index === 3 ? "text-center" : index === 4 ? "text-right" : "text-left"
                    }`}
                  >
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recent.data.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center">
                    <p className="text-sm font-semibold">Belum ada transaksi</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Catat penjualan pertama lewat halaman Transaksi.
                    </p>
                    <Link
                      href="/transaksi?baru=1"
                      className="mt-3 inline-flex rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
                    >
                      Catat penjualan
                    </Link>
                  </td>
                </tr>
              )}
              {recent.data.map((row) => {
                const tone = channelTone(row.channelName);
                return (
                  <tr key={row.id} className="hover:bg-muted/60">
                    <td className="border-b px-2 py-3 text-sm whitespace-nowrap">
                      {formatDateId(row.saleDate)}
                    </td>
                    <td className="max-w-[280px] truncate border-b px-2 py-3 text-sm">
                      {row.productName}
                    </td>
                    <td className="border-b px-2 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${tone.badge}`}
                      >
                        {row.channelName}
                      </span>
                    </td>
                    <td className="border-b px-2 py-3 text-center text-sm tabular-nums">
                      {row.quantity}
                    </td>
                    <td className="border-b px-2 py-3 text-right text-sm font-semibold tabular-nums whitespace-nowrap">
                      {formatRupiah(row.totalAmount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
