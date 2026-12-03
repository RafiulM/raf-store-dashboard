"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { channelTone, formatDateId, formatRupiah, numberFormat } from "@/lib/format";

type Channel = { id: number; name: string; type: string };
type Sale = {
  id: number;
  saleDate: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  note: string | null;
  channelId: number;
  channelName: string;
};

const PAGE_SIZE = 10;

const emptyForm = {
  saleDate: "",
  channelId: "",
  productName: "",
  quantity: "",
  unitPrice: "",
  note: "",
};

export function TransactionsClient({
  initialRows,
  initialHasMore,
  channels,
  openNew,
}: {
  initialRows: Sale[];
  initialHasMore: boolean;
  channels: Channel[];
  openNew: boolean;
}) {
  const [rows, setRows] = useState<Sale[]>(initialRows);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [offset, setOffset] = useState(0);
  const [q, setQ] = useState("");
  const [channelId, setChannelId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState("");

  const [open, setOpen] = useState(openNew);
  const [editing, setEditing] = useState<Sale | null>(null);
  const [form, setForm] = useState(
    openNew
      ? {
          ...emptyForm,
          saleDate: new Date().toISOString().slice(0, 10),
          channelId: channels[0] ? String(channels[0].id) : "",
        }
      : { ...emptyForm },
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Sale | null>(null);
  const [notice, setNotice] = useState("");
  const router = useRouter();
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function showNotice(message: string) {
    setNotice(message);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(""), 4000);
  }

  useEffect(() => {
    return () => {
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
    };
  }, []);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const deleteRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = deleteRef.current;
    if (!dialog) return;
    if (deleteTarget && !dialog.open) dialog.showModal();
    if (!deleteTarget && dialog.open) dialog.close();
  }, [deleteTarget]);

  async function load(nextOffset = 0, override?: { q: string; channelId: string; from: string; to: string }) {
    const filters = override ?? { q, channelId, from, to };
    const params = new URLSearchParams();
    params.set("limit", String(PAGE_SIZE));
    params.set("offset", String(nextOffset));
    if (filters.q) params.set("q", filters.q);
    if (filters.channelId) params.set("channelId", filters.channelId);
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
    setLoading(true);
    setListError("");
    try {
      const response = await fetch(`/api/sales?${params.toString()}`, {
        cache: "no-store",
      });
      if (!response.ok) throw new Error();
      const json = await response.json();
      setRows(json.data);
      setHasMore(json.meta.hasMore);
      setOffset(nextOffset);
    } catch {
      setListError("Gagal memuat transaksi. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void load(0);
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, channelId, from, to]);

  function openCreate() {
    setEditing(null);
    setErrors({});
    setForm({
      ...emptyForm,
      saleDate: new Date().toISOString().slice(0, 10),
      channelId: channels[0] ? String(channels[0].id) : "",
    });
    setOpen(true);
  }

  function openEdit(sale: Sale) {
    setEditing(sale);
    setErrors({});
    setForm({
      saleDate: sale.saleDate,
      channelId: String(sale.channelId),
      productName: sale.productName,
      quantity: String(sale.quantity),
      unitPrice: String(sale.unitPrice),
      note: sale.note ?? "",
    });
    setOpen(true);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.saleDate) nextErrors.saleDate = "Tanggal wajib diisi.";
    if (!form.channelId) nextErrors.channelId = "Channel wajib dipilih.";
    if (!form.productName.trim()) nextErrors.productName = "Nama produk wajib diisi.";
    if (!form.quantity || Number(form.quantity) <= 0)
      nextErrors.quantity = "Jumlah harus lebih dari 0.";
    if (form.unitPrice === "" || Number(form.unitPrice) < 0)
      nextErrors.unitPrice = "Harga tidak boleh negatif.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    setListError("");
    try {
      const payload = {
        saleDate: form.saleDate,
        channelId: Number(form.channelId),
        productName: form.productName.trim(),
        quantity: Number(form.quantity),
        unitPrice: Number(form.unitPrice),
        note: form.note.trim() || undefined,
      };
      const response = await fetch(
        editing ? `/api/sales/${editing.id}` : "/api/sales",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (!response.ok) {
        const json = await response.json().catch(() => null);
        const details = json?.error?.details;
        if (Array.isArray(details) && details.length) {
          setErrors(
            Object.fromEntries(
              details.map((item: { field: string; message: string }) => [
                item.field,
                item.message,
              ]),
            ),
          );
        } else {
          setListError(json?.error?.message ?? "Transaksi gagal disimpan.");
        }
        return;
      }
      setOpen(false);
      showNotice(editing ? "Perubahan transaksi tersimpan." : "Transaksi baru tersimpan.");
      await load(editing ? offset : 0);
      router.refresh();
    } catch {
      setListError("Transaksi gagal disimpan. Periksa koneksi lalu coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/sales/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error();
      setDeleteTarget(null);
      showNotice("Transaksi dihapus.");
      await load(offset);
      router.refresh();
    } catch {
      setListError("Transaksi gagal dihapus. Coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  const totalPage = rows.reduce((sum, row) => sum + row.totalAmount, 0);
  const hasFilter = Boolean(q || channelId || from || to);

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            Catatan penjualan
          </span>
          <h1 className="text-3xl font-bold tracking-tight">Semua transaksi</h1>
          <p className="text-sm text-muted-foreground">
            Catat penjualan baru, lalu rapikan data yang salah input di sini.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="size-4" aria-hidden="true" />
          Catat Penjualan
        </button>
      </section>

      {listError && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {listError}
        </p>
      )}

      <section className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_160px_160px_auto] xl:items-end">
        <div className="relative min-w-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Cari nama produk…"
            aria-label="Cari nama produk"
            className="h-10 w-full rounded-lg border bg-card pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </div>
        <select
          value={channelId}
          onChange={(event) => setChannelId(event.target.value)}
          aria-label="Filter channel"
          className="h-10 rounded-lg border bg-card px-3 text-sm"
        >
          <option value="">Semua channel</option>
          {channels.map((channel) => (
            <option key={channel.id} value={channel.id}>
              {channel.name}
            </option>
          ))}
        </select>
        <label className="flex flex-col gap-1 text-[11px] text-muted-foreground">
          Dari tanggal
          <input
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            className="h-10 rounded-lg border bg-card px-3 text-sm"
          />
        </label>
        <label className="flex flex-col gap-1 text-[11px] text-muted-foreground">
          Sampai tanggal
          <input
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            className="h-10 rounded-lg border bg-card px-3 text-sm"
          />
        </label>
        <button
          type="button"
          disabled={!hasFilter}
          onClick={() => {
            setQ("");
            setChannelId("");
            setFrom("");
            setTo("");
          }}
          className="h-10 rounded-lg border bg-card px-3 text-sm font-medium text-muted-foreground hover:bg-muted disabled:opacity-50"
        >
          Reset
        </button>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold tracking-tight">Daftar transaksi</h2>
          <span className="text-xs tabular-nums text-muted-foreground">
            {loading ? "Memuat…" : `Halaman ini: ${numberFormat.format(rows.length)} transaksi · ${formatRupiah(totalPage)}`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse">
            <thead>
              <tr>
                {["Tanggal", "Produk", "Channel", "Qty", "Harga satuan", "Total", "Aksi"].map(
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
              {rows.map((row) => {
                const tone = channelTone(row.channelName);
                return (
                  <tr key={row.id} className="hover:bg-muted/60">
                    <td className="border-b px-2 py-3 text-sm whitespace-nowrap">
                      {formatDateId(row.saleDate)}
                    </td>
                    <td className="max-w-[260px] border-b px-2 py-3">
                      <span className="block truncate text-sm font-medium">{row.productName}</span>
                      {row.note && (
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {row.note}
                        </span>
                      )}
                    </td>
                    <td className="border-b px-2 py-3">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${tone.badge}`}>
                        {row.channelName}
                      </span>
                    </td>
                    <td className="border-b px-2 py-3 text-center text-sm tabular-nums">{row.quantity}</td>
                    <td className="border-b px-2 py-3 text-right text-sm tabular-nums whitespace-nowrap">
                      {formatRupiah(row.unitPrice)}
                    </td>
                    <td className="border-b px-2 py-3 text-right text-sm font-semibold tabular-nums whitespace-nowrap">
                      {formatRupiah(row.totalAmount)}
                    </td>
                    <td className="border-b px-2 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          aria-label={`Edit transaksi ${row.productName}`}
                          onClick={() => openEdit(row)}
                          className="grid size-8 place-items-center rounded-lg border text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus transaksi ${row.productName}`}
                          onClick={() => setDeleteTarget(row)}
                          className="grid size-8 place-items-center rounded-lg border text-muted-foreground hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <p className="text-sm font-semibold">Tidak ada transaksi yang cocok</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Ubah kata kunci, channel, atau rentang tanggal.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs tabular-nums text-muted-foreground">
            Menampilkan {rows.length === 0 ? 0 : offset + 1}–{offset + rows.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={offset === 0 || loading}
              onClick={() => load(Math.max(0, offset - PAGE_SIZE))}
              className="rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-muted disabled:opacity-50"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={!hasMore || loading}
              onClick={() => load(offset + PAGE_SIZE)}
              className="rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-muted disabled:opacity-50"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </section>

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        onCancel={() => setOpen(false)}
        aria-labelledby="sale-form-title"
        className="m-auto w-[min(620px,calc(100vw-2rem))] rounded-xl border bg-card p-0 shadow-2xl backdrop:bg-black/50"
      >
        <form onSubmit={save} noValidate className="flex max-h-[calc(100vh-4rem)] flex-col">
          <div className="flex items-start justify-between gap-4 border-b p-5">
            <div>
              <h2 id="sale-form-title" className="text-xl font-bold tracking-tight">
                {editing ? "Edit transaksi" : "Catat penjualan"}
              </h2>
              <p className="text-xs text-muted-foreground">
                Total dihitung otomatis dari jumlah × harga satuan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup form"
              className="grid size-8 shrink-0 place-items-center rounded-lg border text-muted-foreground hover:bg-muted"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid gap-4 overflow-y-auto p-5 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              Tanggal
              <input
                type="date"
                value={form.saleDate}
                onChange={(event) => setForm({ ...form, saleDate: event.target.value })}
                aria-invalid={errors.saleDate ? true : undefined}
                className="h-10 rounded-lg border bg-card px-3 text-sm text-foreground"
              />
              {errors.saleDate && <em className="not-italic text-[11px] text-destructive">{errors.saleDate}</em>}
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              Channel
              <select
                value={form.channelId}
                onChange={(event) => setForm({ ...form, channelId: event.target.value })}
                aria-invalid={errors.channelId ? true : undefined}
                className="h-10 rounded-lg border bg-card px-3 text-sm text-foreground"
              >
                <option value="">Pilih channel</option>
                {channels.map((channel) => (
                  <option key={channel.id} value={channel.id}>
                    {channel.name}
                  </option>
                ))}
              </select>
              {errors.channelId && <em className="not-italic text-[11px] text-destructive">{errors.channelId}</em>}
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground sm:col-span-2">
              Nama produk
              <input
                type="text"
                value={form.productName}
                onChange={(event) => setForm({ ...form, productName: event.target.value })}
                placeholder="Contoh: Kaos Oversize Basic Hitam"
                aria-invalid={errors.productName ? true : undefined}
                className="h-10 rounded-lg border bg-card px-3 text-sm text-foreground"
              />
              {errors.productName && <em className="not-italic text-[11px] text-destructive">{errors.productName}</em>}
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              Jumlah
              <input
                type="number"
                min={1}
                value={form.quantity}
                onChange={(event) => setForm({ ...form, quantity: event.target.value })}
                placeholder="0"
                aria-invalid={errors.quantity ? true : undefined}
                className="h-10 rounded-lg border bg-card px-3 text-sm text-foreground"
              />
              {errors.quantity && <em className="not-italic text-[11px] text-destructive">{errors.quantity}</em>}
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              Harga satuan (Rp)
              <input
                type="number"
                min={0}
                value={form.unitPrice}
                onChange={(event) => setForm({ ...form, unitPrice: event.target.value })}
                placeholder="0"
                aria-invalid={errors.unitPrice ? true : undefined}
                className="h-10 rounded-lg border bg-card px-3 text-sm text-foreground"
              />
              {errors.unitPrice && <em className="not-italic text-[11px] text-destructive">{errors.unitPrice}</em>}
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground sm:col-span-2">
              Catatan (opsional)
              <textarea
                rows={2}
                value={form.note}
                onChange={(event) => setForm({ ...form, note: event.target.value })}
                placeholder="Misal: repeat order, ada diskon, ukuran L"
                className="rounded-lg border bg-card px-3 py-2 text-sm text-foreground"
              />
            </label>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 sm:col-span-2">
              <span className="flex flex-col gap-0.5">
                <span className="text-[11px] font-medium text-primary">Total transaksi</span>
                <span className="text-[11px] text-muted-foreground">
                  {form.quantity || 0} × {formatRupiah(Number(form.unitPrice) || 0)}
                </span>
              </span>
              <strong className="text-xl font-bold tabular-nums text-primary whitespace-nowrap">
                {formatRupiah((Number(form.quantity) || 0) * (Number(form.unitPrice) || 0))}
              </strong>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t bg-muted/50 p-4">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border bg-card px-4 py-2 text-sm font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {saving ? "Menyimpan…" : editing ? "Simpan perubahan" : "Simpan transaksi"}
            </button>
          </div>
        </form>
      </dialog>

      <dialog
        ref={deleteRef}
        onClose={() => setDeleteTarget(null)}
        onCancel={() => setDeleteTarget(null)}
        aria-labelledby="delete-title"
        className="m-auto w-[min(420px,calc(100vw-2rem))] rounded-xl border bg-card p-5 shadow-2xl backdrop:bg-black/50"
      >
        <h2 id="delete-title" className="text-lg font-bold">
          Hapus transaksi ini?
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {deleteTarget?.productName} · {formatRupiah(deleteTarget?.totalAmount ?? 0)}. Data
          yang dihapus tidak bisa dikembalikan.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            className="rounded-lg border bg-card px-4 py-2 text-sm font-medium"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={remove}
            disabled={saving}
            className="rounded-lg bg-destructive px-4 py-2 text-sm font-semibold text-white hover:bg-destructive/90 disabled:opacity-60"
          >
            Hapus transaksi
          </button>
        </div>
      </dialog>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-[#0e9f6e]/30 bg-card px-4 py-3 text-sm shadow-xl"
        >
          <CheckCircle2 className="size-4 text-[#0e9f6e]" aria-hidden="true" />
          <span className="font-medium">{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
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
