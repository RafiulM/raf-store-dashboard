"use client";

import { useMemo, useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompact, formatDateShort, formatRupiah } from "@/lib/format";

type TrendPoint = {
  date: string;
  total: number;
  count: number;
  channels: Record<string, number>;
};

const COLORS: Record<string, string> = {
  Tokopedia: "#0f9f5f",
  Shopee: "#ee4d2d",
  "Toko Offline": "#2563eb",
};

const PRESETS = [
  { id: "7", label: "7 hari" },
  { id: "30", label: "30 hari" },
  { id: "mtd", label: "Bulan ini" },
] as const;

function jakartaToday() {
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

function rangeFor(preset: string) {
  const today = jakartaToday();
  if (preset === "7") return { from: shift(today, -6), to: today };
  if (preset === "mtd") return { from: `${today.slice(0, 7)}-01`, to: today };
  return { from: shift(today, -29), to: today };
}

const COLORS_BY_NAME: Record<string, string> = COLORS;

function ChartTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    color: string;
    dataKey: string;
    payload?: TrendPoint & { label: string };
  }>;
  label?: string;
}) {
  if (!active || !payload?.length || !label) return null;
  const point = payload[0].payload;
  const total = payload.find((item) => item.dataKey === "total");
  return (
    <div className="min-w-[150px] rounded-lg border bg-card px-3 py-2 shadow-lg">
      <p className="mb-1 text-[11px] text-muted-foreground">{label}</p>
      <p className="text-sm font-bold tabular-nums">
        {formatRupiah(Number(total?.value ?? point?.total ?? payload[0].value))}
      </p>
      <p className="text-[11px] text-muted-foreground">
        {point?.count ?? 0} transaksi
      </p>
      <div className="mt-1.5 flex flex-col gap-0.5">
        {Object.entries(point?.channels ?? {}).map(([name, value]) => (
          <span key={name} className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <span
              className="size-1.5 rounded-full"
              style={{ background: COLORS_BY_NAME[name] ?? "#4f46e5" }}
            />
            {name}: {formatRupiah(value)}
          </span>
        ))}
      </div>
    </div>
  );
}

export function TrendChart({
  initialTrend,
  initialRange,
  channelNames,
}: {
  initialTrend: TrendPoint[];
  initialRange: { from: string; to: string };
  channelNames: string[];
}) {
  const [trend, setTrend] = useState(initialTrend);
  const [range, setRange] = useState(initialRange);
  const [preset, setPreset] = useState<string>("30");
  const [mode, setMode] = useState<"total" | "channel">("total");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [customOpen, setCustomOpen] = useState(false);
  const [customFrom, setCustomFrom] = useState(initialRange.from);
  const [customTo, setCustomTo] = useState(initialRange.to);

  const data = useMemo(
    () =>
      trend.map((point) => {
        const flat: Record<string, number | string | Record<string, number>> = {
          ...point,
          label: formatDateShort(point.date),
        };
        for (const name of channelNames) {
          flat[name] = point.channels[name] ?? 0;
        }
        return flat;
      }),
    [trend, channelNames],
  );

  async function applyRange(nextFrom: string, nextTo: string, nextPreset: string) {
    setPreset(nextPreset);
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `/api/dashboard/trend?from=${nextFrom}&to=${nextTo}`,
        { cache: "no-store" },
      );
      if (!response.ok) throw new Error("Gagal memuat tren.");
      const json = await response.json();
      setTrend(json.data.trend);
      setRange(json.data.range);
    } catch {
      setError("Gagal memuat tren. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  function choosePreset(next: string) {
    setCustomOpen(false);
    const nextRange = rangeFor(next);
    void applyRange(nextRange.from, nextRange.to, next);
  }

  return (
    <section className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold tracking-tight">Tren penjualan</h2>
          <p className="text-xs text-muted-foreground">
            {mode === "total" ? "Total omzet semua channel" : "Omzet per channel"} ·{" "}
            {formatDateShort(range.from)} – {formatDateShort(range.to)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Pilih periode" className="inline-flex gap-0.5 rounded-lg bg-muted p-1">
            {PRESETS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={preset === item.id}
                onClick={() => choosePreset(item.id)}
                className={
                  preset === item.id
                    ? "rounded-md bg-card px-3 py-1.5 text-xs font-semibold shadow-sm"
                    : "rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                }
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={preset === "custom"}
              onClick={() => setCustomOpen((open) => !open)}
              className={
                preset === "custom"
                  ? "rounded-md bg-card px-3 py-1.5 text-xs font-semibold shadow-sm"
                  : "rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
              }
            >
              Kustom
            </button>
          </div>
          <div
            role="group"
            aria-label="Tampilan grafik"
            className="inline-flex gap-0.5 rounded-lg border bg-card p-1"
          >
            {[
              { id: "total", label: "Total" },
              { id: "channel", label: "Per channel" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={mode === item.id}
                onClick={() => setMode(item.id as "total" | "channel")}
                className={
                  mode === item.id
                    ? "rounded-md bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"
                    : "rounded-md px-3 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                }
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {customOpen && (
        <div className="flex flex-wrap items-end gap-2 rounded-lg border bg-muted/40 p-3">
          <label className="flex flex-col gap-1 text-[11px] text-muted-foreground">
            Dari tanggal
            <input
              type="date"
              value={customFrom}
              max={customTo}
              onChange={(event) => setCustomFrom(event.target.value)}
              className="h-9 rounded-lg border bg-card px-2.5 text-xs"
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] text-muted-foreground">
            Sampai tanggal
            <input
              type="date"
              value={customTo}
              min={customFrom}
              onChange={(event) => setCustomTo(event.target.value)}
              className="h-9 rounded-lg border bg-card px-2.5 text-xs"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              if (customFrom && customTo && customFrom <= customTo) {
                void applyRange(customFrom, customTo, "custom");
              }
            }}
            className="h-9 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Terapkan
          </button>
          <span className="text-[11px] text-muted-foreground">
            Pilih rentang bebas sesuai kebutuhan.
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
        {mode === "total" ? (
          <span className="inline-flex items-center gap-2">
            <span className="size-2 rounded-full bg-primary" /> Omzet
          </span>
        ) : (
          channelNames.map((name) => (
            <span key={name} className="inline-flex items-center gap-2">
              <span
                className="size-2 rounded-full"
                style={{ background: COLORS[name] ?? "#4f46e5" }}
              />
              {name}
            </span>
          ))
        )}
        {loading && <span className="text-primary">Memuat…</span>}
        {error && <span className="text-destructive">{error}</span>}
      </div>

      {trend.every((point) => point.total === 0) ? (
        <div className="grid h-72 place-items-center rounded-lg bg-muted/40 text-center">
          <div>
            <p className="text-sm font-semibold">Belum ada penjualan</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Data tren muncul setelah transaksi pertama tercatat.
            </p>
          </div>
        </div>
      ) : (
      <div className="h-72 w-full min-w-0" aria-busy={loading}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="rafArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4f46e5" stopOpacity={0.22} />
                <stop offset="100%" stopColor="#4f46e5" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#e9ecf5" strokeDasharray="4 6" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: "#8c95a8" }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              minTickGap={24}
            />
            <YAxis
              tickFormatter={(value: number) => formatCompact(value)}
              tick={{ fontSize: 10, fill: "#8c95a8" }}
              tickLine={false}
              axisLine={false}
              width={48}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: "#d3d8e6", strokeDasharray: "4 4" }} />
            {mode === "total" ? (
              <Area
                type="monotone"
                dataKey="total"
                stroke="#4f46e5"
                strokeWidth={2.5}
                fill="url(#rafArea)"
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, fill: "#fff" }}
              />
            ) : (
              channelNames.map((name) => (
                <Line
                  key={name}
                  type="monotone"
                  dataKey={name}
                  stroke={COLORS[name] ?? "#4f46e5"}
                  strokeWidth={2.5}
                  dot={false}
                  connectNulls
                />
              ))
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      )}
    </section>
  );
}
