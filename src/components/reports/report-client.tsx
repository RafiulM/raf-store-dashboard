"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Download, Package, Trophy, Wallet, Calculator, X } from "lucide-react";
import {
  channelTone,
  formatDateId,
  formatDateShort,
  formatRupiah,
  numberFormat,
} from "@/lib/format";

type ChannelTotal = { name: string; count: number; total: number };
type Sale = {
  id: number;
  saleDate: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  channelName: string;
};

type Report = {
  total: number;
  count: number;
  average: number;
  totalQuantity: number;
  perChannel: ChannelTotal[];
  rows: Sale[];
};

function today() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function shift(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function presets() {
  const end = today();
  const start = `${end.slice(0, 7)}-01`;
  const prevEndDate = new Date(`${start}T00:00:00Z`);
  prevEndDate.setUTCDate(prevEndDate.getUTCDate() - 1);
  const prevEnd = prevEndDate.toISOString().slice(0, 10);
  return [
    { id: "bulan-ini", label: "Bulan ini", from: start, to: end },
    { id: "bulan-lalu", label: "Bulan lalu", from: `${prevEnd.slice(0, 7)}-01`, to: prevEnd },
    { id: "7-hari", label: "7 hari terakhir", from: shift(end, -6), to: end },
    { id: "30-hari", label: "30 hari terakhir", from: shift(end, -29), to: end },
  ];
}

export function ReportClient({
  initialReport,
  initialRange,
}: {
  initialReport: Report;
  initialRange: { from: string; to: string };
}) {
  const options = presets();
  const [from, setFrom] = useState(initialRange.from);
  const [to, setTo] = useState(initialRange.to);
  const [preset, setPreset] = useState("bulan-ini");
  const [report, setReport] = useState(initialReport);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [downloadNote, setDownloadNote] = useState("");
  const downloadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function announceDownload() {
    setDownloadNote("CSV sedang diunduh. Cek folder Download.");
    if (downloadTimer.current) clearTimeout(downloadTimer.current);
    downloadTimer.current = setTimeout(() => setDownloadNote(""), 4000);
  }

  useEffect(() => {
    return () => {
      if (downloadTimer.current) clearTimeout(downloadTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!from || !to || from > to) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/api/reports?from=${from}&to=${to}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const json = await response.json();
        setReport(json.data);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError("Gagal memuat laporan. Coba lagi.");
        }
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [from, to]);

  const best = report.perChannel.reduce<ChannelTotal | null>(
    (top, channel) => (!top || channel.total > top.total ? channel : top),
    null,
  );

  const shares = report.perChannel.map((channel) => ({
    ...channel,
    share: report.total ? Math.round((channel.total / report.total) * 100) : 0,
  }));

  const detail = report.rows.slice(0, 8);

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            Evaluasi &amp; pajak
          </span>
          <h1 className="text-3xl font-bold tracking-tight">Laporan penjualan</h1>
          <p className="text-sm text-muted-foreground">
            Pilih periode, lihat rekapnya, lalu unduh CSV untuk arsip.
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <a
            href={`/api/reports/export?from=${from}&to=${to}`}
            download
            onClick={announceDownload}
            aria-disabled={report.count === 0}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${
              report.count === 0
                ? "pointer-events-none bg-muted text-muted-foreground"
                : "bg-primary text-primary-foreground hover:bg-primary/90"
            }`}
          >
            <Download className="size-4" aria-hidden="true" />
            Unduh CSV
          </a>
          <span className="max-w-[320px] text-right text-[11px] text-muted-foreground">
            {loading
              ? "Memuat laporan…"
              : report.count === 0
                ? "Tidak ada data pada periode ini."
                : `${numberFormat.format(report.count)} transaksi · laporan-penjualan-raf-store-${from}_s.d.-${to}.csv`}
          </span>
        </div>
      </section>

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <section className="flex flex-col gap-4 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Preset periode">
            {options.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={preset === option.id}
                onClick={() => {
                  setPreset(option.id);
                  setFrom(option.from);
                  setTo(option.to);
                }}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                  preset === option.id
                    ? "border-primary bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <span className="text-xs tabular-nums text-muted-foreground">
            Periode aktif: {formatDateShort(from)} – {formatDateShort(to)}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[180px_180px_auto_minmax(0,1fr)] xl:items-end">
          <label className="flex flex-col gap-1 text-[11px] text-muted-foreground">
            Mulai
            <input
              type="date"
              value={from}
              max={to}
              onChange={(event) => {
                setFrom(event.target.value);
                setPreset("kustom");
              }}
              className="h-10 rounded-lg border bg-card px-3 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] text-muted-foreground">
            Selesai
            <input
              type="date"
              value={to}
              min={from}
              onChange={(event) => {
                setTo(event.target.value);
                setPreset("kustom");
              }}
              className="h-10 rounded-lg border bg-card px-3 text-sm"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              setPreset("bulan-ini");
              setFrom(options[0].from);
              setTo(options[0].to);
            }}
            className="h-10 rounded-lg border bg-card px-3 text-sm font-medium text-muted-foreground hover:bg-muted"
          >
            Reset ke bulan ini
          </button>
          <span className="text-[11px] text-muted-foreground xl:justify-self-end">
            Angka di layar dan CSV selalu sama
          </span>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total omzet", value: formatRupiah(report.total), hint: `${numberFormat.format(report.count)} transaksi`, icon: Wallet },
          {
            label: "Barang terjual",
            value: `${numberFormat.format(report.totalQuantity)} pcs`,
            hint: "Dari semua transaksi",
            icon: Package,
          },
          { label: "Rata-rata transaksi", value: formatRupiah(report.average), hint: "Nilai keranjang", icon: Calculator },
          { label: "Channel terbaik", value: best && report.total ? best.name : "—", hint: best && report.total ? `${formatRupiah(best.total)} · ${Math.round((best.total / report.total) * 100)}%` : "Belum ada penjualan", icon: Trophy },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="flex flex-col gap-2 rounded-xl border bg-card p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">{card.label}</span>
                <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
              </div>
              <strong className="truncate text-2xl font-bold tracking-tight tabular-nums">
                {card.value}
              </strong>
              <span className="text-[11px] text-muted-foreground">{card.hint}</span>
            </div>
          );
        })}
      </section>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="flex flex-col gap-3 rounded-xl border bg-card p-5 shadow-sm">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Rekap per channel</h2>
            <p className="text-xs text-muted-foreground">
              {formatDateId(from)} – {formatDateId(to)}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse">
              <thead>
                <tr>
                  {["Channel", "Transaksi", "Omzet", "Kontribusi"].map((head, index) => (
                    <th
                      key={head}
                      scope="col"
                      className={`border-b px-2 pb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground ${
                        index === 0 || index === 3 ? "text-left" : "text-right"
                      }`}
                    >
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shares.map((channel) => {
                  const tone = channelTone(channel.name);
                  return (
                    <tr key={channel.name} className="hover:bg-muted/60">
                      <td className="border-b px-2 py-3">
                        <span className="inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap">
                          <span className="size-2 rounded-full" style={{ background: tone.dot }} />
                          {channel.name}
                        </span>
                      </td>
                      <td className="border-b px-2 py-3 text-right text-sm tabular-nums">
                        {numberFormat.format(channel.count)}
                      </td>
                      <td className="border-b px-2 py-3 text-right text-sm font-semibold tabular-nums whitespace-nowrap">
                        {formatRupiah(channel.total)}
                      </td>
                      <td className="border-b px-2 py-3">
                        <div className="flex items-center gap-2">
                          <span className="h-1.5 min-w-[60px] flex-1 overflow-hidden rounded-full bg-muted">
                            <span
                              className="block h-full rounded-full"
                              style={{ width: `${channel.share}%`, background: tone.dot }}
                            />
                          </span>
                          <span className="w-8 text-right text-[11px] tabular-nums text-muted-foreground">
                            {channel.share}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                <tr>
                  <td className="px-2 py-3 text-sm font-bold">Total</td>
                  <td className="px-2 py-3 text-right text-sm font-bold tabular-nums">
                    {numberFormat.format(report.count)}
                  </td>
                  <td className="px-2 py-3 text-right text-sm font-bold tabular-nums whitespace-nowrap">
                    {formatRupiah(report.total)}
                  </td>
                  <td className="px-2 py-3 text-[11px] text-muted-foreground">100%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-sm">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Komposisi omzet</h2>
            <p className="text-xs text-muted-foreground">Porsi tiap channel pada periode ini</p>
          </div>
          <div className="flex h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            {shares.map((channel) => {
              const tone = channelTone(channel.name);
              return (
                <span
                  key={channel.name}
                  style={{ width: `${channel.share}%`, background: tone.dot }}
                />
              );
            })}
          </div>
          <ul className="flex flex-col gap-3">
            {shares.map((channel) => {
              const tone = channelTone(channel.name);
              return (
                <li key={channel.name} className="flex items-center justify-between gap-3">
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <span className="size-2 shrink-0 rounded-full" style={{ background: tone.dot }} />
                    <span className="truncate text-sm text-muted-foreground">{channel.name}</span>
                  </span>
                  <strong className="text-sm font-semibold tabular-nums whitespace-nowrap">
                    {formatRupiah(channel.total)}
                  </strong>
                </li>
              );
            })}
          </ul>
          <p className="mt-auto rounded-lg bg-muted px-3 py-2 text-[11px] text-muted-foreground">
            Total periode ini{" "}
            <strong className="font-semibold text-foreground">{formatRupiah(report.total)}</strong>
          </p>
        </section>
      </div>

      <section className="flex flex-col gap-3 rounded-xl border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Rincian transaksi</h2>
            <p className="text-xs text-muted-foreground">
              Delapan transaksi terbaru pada periode ini
            </p>
          </div>
          <span className="text-xs text-muted-foreground">
            {report.count > detail.length
              ? `Menampilkan ${detail.length} dari ${numberFormat.format(report.count)} — sisanya ada di CSV`
              : `${numberFormat.format(report.count)} transaksi`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse">
            <thead>
              <tr>
                {["Tanggal", "Produk", "Channel", "Qty", "Harga satuan", "Total"].map(
                  (head, index) => (
                    <th
                      key={head}
                      scope="col"
                      className={`border-b px-2 pb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground ${
                        index === 3 ? "text-center" : index >= 4 ? "text-right" : "text-left"
                      }`}
                    >
                      {head}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {detail.map((row) => {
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
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${tone.badge}`}>
                        {row.channelName}
                      </span>
                    </td>
                    <td className="border-b px-2 py-3 text-center text-sm tabular-nums">
                      {row.quantity}
                    </td>
                    <td className="border-b px-2 py-3 text-right text-sm tabular-nums whitespace-nowrap">
                      {formatRupiah(row.unitPrice)}
                    </td>
                    <td className="border-b px-2 py-3 text-right text-sm font-semibold tabular-nums whitespace-nowrap">
                      {formatRupiah(row.totalAmount)}
                    </td>
                  </tr>
                );
              })}
              {detail.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <p className="text-sm font-semibold">Belum ada transaksi di periode ini</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Pilih rentang tanggal lain atau kembali ke bulan ini.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {downloadNote && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-[#0e9f6e]/30 bg-card px-4 py-3 text-sm shadow-xl"
        >
          <CheckCircle2 className="size-4 text-[#0e9f6e]" aria-hidden="true" />
          <span className="font-medium">{downloadNote}</span>
          <button
            type="button"
            onClick={() => setDownloadNote("")}
            aria-label="Tutup notifikasi"
            className="ml-1 grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
