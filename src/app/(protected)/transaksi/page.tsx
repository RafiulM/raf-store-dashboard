import type { Metadata } from "next";
import { TransactionsClient } from "@/components/transactions/transactions-client";
import { requireSession } from "@/lib/session";
import { listChannels, listSales } from "@/services/sales.service";

export const metadata: Metadata = { title: "Transaksi" };
export const dynamic = "force-dynamic";

export default async function TransaksiPage({
  searchParams,
}: {
  searchParams: Promise<{ baru?: string }>;
}) {
  const { user } = await requireSession();
  const [channels, sales, params] = await Promise.all([
    listChannels(),
    listSales(user.id, { limit: 10, offset: 0 }),
    searchParams,
  ]);

  return (
    <TransactionsClient
      initialRows={sales.data}
      initialHasMore={sales.meta.hasMore}
      channels={channels}
      openNew={params.baru === "1"}
    />
  );
}
