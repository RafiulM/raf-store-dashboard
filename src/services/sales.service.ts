import "server-only";
import { and, asc, desc, eq, gte, ilike, lte, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { channels, sales } from "@/db/schema";
import { calculateTotal } from "@/lib/sales";
import type {
  CreateSaleInput,
  ListSalesInput,
  ReportInput,
  UpdateSaleInput,
} from "@/validators/sales";

export type ChannelRow = {
  id: number;
  name: string;
  type: string;
};

export type SaleRow = {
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

const saleFields = {
  id: sales.id,
  saleDate: sales.saleDate,
  productName: sales.productName,
  quantity: sales.quantity,
  unitPrice: sales.unitPrice,
  totalAmount: sales.totalAmount,
  note: sales.note,
  channelId: sales.channelId,
  channelName: channels.name,
};

export async function listChannels(): Promise<ChannelRow[]> {
  return db
    .select({ id: channels.id, name: channels.name, type: channels.type })
    .from(channels)
    .where(eq(channels.isActive, true))
    .orderBy(asc(channels.id));
}

export async function listSales(userId: string, input: ListSalesInput) {
  const filters: SQL[] = [eq(sales.userId, userId)];
  if (input.from) filters.push(gte(sales.saleDate, input.from));
  if (input.to) filters.push(lte(sales.saleDate, input.to));
  if (input.channelId) filters.push(eq(sales.channelId, input.channelId));
  if (input.q) filters.push(ilike(sales.productName, `%${input.q}%`));

  const rows = await db
    .select(saleFields)
    .from(sales)
    .innerJoin(channels, eq(sales.channelId, channels.id))
    .where(and(...filters))
    .orderBy(desc(sales.saleDate), desc(sales.id))
    .limit(input.limit + 1)
    .offset(input.offset);

  return {
    data: rows.slice(0, input.limit),
    meta: {
      limit: input.limit,
      offset: input.offset,
      hasMore: rows.length > input.limit,
    },
  };
}

export async function getSale(userId: string, id: number) {
  const [row] = await db
    .select(saleFields)
    .from(sales)
    .innerJoin(channels, eq(sales.channelId, channels.id))
    .where(and(eq(sales.id, id), eq(sales.userId, userId)))
    .limit(1);
  return row;
}

export async function createSale(userId: string, input: CreateSaleInput) {
  const channel = await db
    .select({ id: channels.id })
    .from(channels)
    .where(and(eq(channels.id, input.channelId), eq(channels.isActive, true)))
    .limit(1);
  if (!channel.length) return null;

  const totalAmount = calculateTotal(input.quantity, input.unitPrice);
  const [row] = await db
    .insert(sales)
    .values({
      userId,
      channelId: input.channelId,
      saleDate: input.saleDate,
      productName: input.productName,
      quantity: input.quantity,
      unitPrice: input.unitPrice,
      totalAmount,
      note: input.note?.trim() ? input.note.trim() : null,
    })
    .returning({ id: sales.id });
  return getSale(userId, row.id);
}

export async function updateSale(
  userId: string,
  id: number,
  input: UpdateSaleInput,
) {
  const current = await getSale(userId, id);
  if (!current) return null;

  if (input.channelId !== undefined) {
    const channel = await db
      .select({ id: channels.id })
      .from(channels)
      .where(and(eq(channels.id, input.channelId), eq(channels.isActive, true)))
      .limit(1);
    if (!channel.length) return null;
  }

  const quantity = input.quantity ?? current.quantity;
  const unitPrice = input.unitPrice ?? current.unitPrice;

  await db
    .update(sales)
    .set({
      ...(input.saleDate !== undefined ? { saleDate: input.saleDate } : {}),
      ...(input.channelId !== undefined ? { channelId: input.channelId } : {}),
      ...(input.productName !== undefined
        ? { productName: input.productName }
        : {}),
      ...(input.quantity !== undefined ? { quantity: input.quantity } : {}),
      ...(input.unitPrice !== undefined ? { unitPrice: input.unitPrice } : {}),
      ...(input.note !== undefined
        ? { note: input.note?.trim() ? input.note.trim() : null }
        : {}),
      totalAmount: calculateTotal(quantity, unitPrice),
    })
    .where(and(eq(sales.id, id), eq(sales.userId, userId)));

  return getSale(userId, id);
}

export async function deleteSale(userId: string, id: number) {
  const [row] = await db
    .delete(sales)
    .where(and(eq(sales.id, id), eq(sales.userId, userId)))
    .returning({ id: sales.id });
  return Boolean(row);
}

type SummaryTotals = {
  todayTotal: number;
  todayCount: number;
  yesterdayTotal: number;
  yesterdayCount: number;
  monthTotal: number;
  monthCount: number;
  prevTotal: number;
  prevCount: number;
};

async function totalsFor(userId: string, from: string, to: string) {
  const result = await db.execute(sql`
    select
      coalesce(sum(total_amount), 0)::float8 as total,
      count(*)::int as count
    from sales
    where user_id = ${userId} and sale_date between ${from}::date and ${to}::date
  `);
  const row = result.rows[0] as { total: number; count: number };
  return { total: Number(row.total), count: Number(row.count) };
}

export async function getSummary(
  userId: string,
  dates: { today: string; yesterday: string; monthStart: string; prevStart: string; prevEnd: string },
) {
  const [today, yesterday, month, prev] = await Promise.all([
    totalsFor(userId, dates.today, dates.today),
    totalsFor(userId, dates.yesterday, dates.yesterday),
    totalsFor(userId, dates.monthStart, dates.today),
    totalsFor(userId, dates.prevStart, dates.prevEnd),
  ]);

  const perChannel = await db.execute(sql`
    select c.id, c.name, c.type,
      coalesce(sum(s.total_amount), 0)::float8 as total,
      count(s.id)::int as count
    from channels c
    left join sales s
      on s.channel_id = c.id
      and s.user_id = ${userId}
      and s.sale_date between ${dates.monthStart}::date and ${dates.today}::date
    where c.is_active = true
    group by c.id, c.name, c.type
    order by total desc, c.id asc
  `);

  const totals: SummaryTotals = {
    todayTotal: today.total,
    todayCount: today.count,
    yesterdayTotal: yesterday.total,
    yesterdayCount: yesterday.count,
    monthTotal: month.total,
    monthCount: month.count,
    prevTotal: prev.total,
    prevCount: prev.count,
  };

  return {
    totals,
    perChannel: (perChannel.rows as Array<{ id: number; name: string; type: string; total: number; count: number }>).map((row) => ({
      id: Number(row.id),
      name: row.name,
      type: row.type,
      total: Number(row.total),
      count: Number(row.count),
    })),
  };
}

export async function getTrend(userId: string, from: string, to: string) {
  const result = await db.execute(sql`
    select s.sale_date::text as date, c.name as channel,
      sum(s.total_amount)::float8 as total, count(*)::int as count
    from sales s
    inner join channels c on c.id = s.channel_id
    where s.user_id = ${userId}
      and s.sale_date between ${from}::date and ${to}::date
    group by s.sale_date, c.name
    order by s.sale_date asc
  `);

  const rows = result.rows as Array<{
    date: string;
    channel: string;
    total: number;
    count: number;
  }>;

  const days: Array<{
    date: string;
    total: number;
    count: number;
    channels: Record<string, number>;
  }> = [];
  const start = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  for (let cursor = start.getTime(); cursor <= end.getTime(); cursor += 86_400_000) {
    const iso = new Date(cursor).toISOString().slice(0, 10);
    days.push({ date: iso, total: 0, count: 0, channels: {} });
  }
  const byDate = new Map(days.map((day) => [day.date, day]));
  for (const row of rows) {
    const day = byDate.get(row.date);
    if (!day) continue;
    day.total += Number(row.total);
    day.count += Number(row.count);
    day.channels[row.channel] = Number(row.total);
  }
  return days;
}

export async function getReport(userId: string, input: ReportInput) {
  const [aggregate, perChannel, detail, quantity] = await Promise.all([
    totalsFor(userId, input.from, input.to),
    db.execute(sql`
      select c.name,
        count(s.id)::int as count,
        coalesce(sum(s.total_amount), 0)::float8 as total
      from channels c
      left join sales s
        on s.channel_id = c.id
        and s.user_id = ${userId}
        and s.sale_date between ${input.from}::date and ${input.to}::date
      where c.is_active = true
      group by c.name
      order by total desc, c.name asc
    `),
    db
      .select(saleFields)
      .from(sales)
      .innerJoin(channels, eq(sales.channelId, channels.id))
      .where(
        and(
          eq(sales.userId, userId),
          gte(sales.saleDate, input.from),
          lte(sales.saleDate, input.to),
        ),
      )
      .orderBy(desc(sales.saleDate), desc(sales.id))
      .limit(500),
    db.execute(sql`
      select coalesce(sum(quantity), 0)::int as quantity
      from sales
      where user_id = ${userId}
        and sale_date between ${input.from}::date and ${input.to}::date
    `),
  ]);

  const channelTotals = (perChannel.rows as Array<{ name: string; count: number; total: number }>).map((row) => ({
    name: row.name,
    count: Number(row.count),
    total: Number(row.total),
  }));

  const quantityRow = quantity.rows[0] as { quantity: number };

  return {
    total: aggregate.total,
    count: aggregate.count,
    average: aggregate.count ? aggregate.total / aggregate.count : 0,
    totalQuantity: Number(quantityRow.quantity),
    perChannel: channelTotals,
    rows: detail,
  };
}
