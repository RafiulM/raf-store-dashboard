import { relations } from "drizzle-orm";
import {
  date,
  index,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { channels } from "./channels";
import { user } from "./user";

export const sales = pgTable(
  "sales",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    channelId: integer("channel_id")
      .notNull()
      .references(() => channels.id, { onDelete: "restrict" }),
    saleDate: date("sale_date", { mode: "string" }).notNull(),
    productName: varchar("product_name", { length: 160 }).notNull(),
    quantity: integer("quantity").notNull(),
    unitPrice: numeric("unit_price", {
      precision: 12,
      scale: 2,
      mode: "number",
    }).notNull(),
    totalAmount: numeric("total_amount", {
      precision: 14,
      scale: 2,
      mode: "number",
    }).notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("sales_user_date_idx").on(table.userId, table.saleDate.desc()),
    index("sales_user_channel_idx").on(table.userId, table.channelId),
    index("sales_date_idx").on(table.saleDate),
  ],
);

export const salesRelations = relations(sales, ({ one }) => ({
  channel: one(channels, {
    fields: [sales.channelId],
    references: [channels.id],
  }),
  user: one(user, { fields: [sales.userId], references: [user.id] }),
}));
