export const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export const numberFormat = new Intl.NumberFormat("id-ID");

export function formatRupiah(value: number) {
  return rupiah.format(Math.round(value)).replace(/\u00a0/g, " ");
}

export function formatCompact(value: number) {
  if (value >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(1).replace(".", ",")} M`;
  }
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(".", ",")} jt`;
  }
  if (value >= 1_000) return `${Math.round(value / 1_000)} rb`;
  return String(Math.round(value));
}

export function formatDateId(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatDateShort(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export const CHANNEL_TONES: Record<
  string,
  { dot: string; badge: string }
> = {
  Tokopedia: {
    dot: "#0f9f5f",
    badge: "bg-[#e6f6ed] text-[#0f7a4a]",
  },
  Shopee: {
    dot: "#ee4d2d",
    badge: "bg-[#fdeeea] text-[#b83a20]",
  },
  "Toko Offline": {
    dot: "#2563eb",
    badge: "bg-[#e8f0fe] text-[#1d4fc4]",
  },
};

export function channelTone(name: string) {
  return CHANNEL_TONES[name] ?? { dot: "#4f46e5", badge: "bg-muted text-foreground" };
}
