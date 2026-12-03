import { z } from "zod";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a YYYY-MM-DD date.")
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), "Invalid date.");

const productName = z.string().trim().min(1).max(160);
const quantity = z.coerce.number().int().min(1).max(100_000);
const unitPrice = z.coerce.number().min(0).max(1_000_000_000_000);
const note = z.string().trim().max(500);

export const createSaleSchema = z
  .object({
    saleDate: isoDate,
    channelId: z.coerce.number().int().positive(),
    productName,
    quantity,
    unitPrice,
    note: note.optional(),
  })
  .strict();

export const updateSaleSchema = z
  .object({
    saleDate: isoDate.optional(),
    channelId: z.coerce.number().int().positive().optional(),
    productName: productName.optional(),
    quantity: quantity.optional(),
    unitPrice: unitPrice.optional(),
    note: note.nullable().optional(),
  })
  .strict()
  .refine(
    (value) => Object.values(value).some((item) => item !== undefined),
    "Provide at least one field to update.",
  );

export const saleIdSchema = z.coerce.number().int().positive();

export const listSalesSchema = z
  .object({
    from: isoDate.optional(),
    to: isoDate.optional(),
    channelId: z.coerce.number().int().positive().optional(),
    q: z.string().trim().max(160).optional(),
    limit: z.coerce.number().int().min(1).max(200).default(50),
    offset: z.coerce.number().int().min(0).max(1_000_000).default(0),
  })
  .strict();

export const reportSchema = z
  .object({ from: isoDate, to: isoDate })
  .strict()
  .refine((value) => value.from <= value.to, "The start date must come first.");

export type CreateSaleInput = z.infer<typeof createSaleSchema>;
export type UpdateSaleInput = z.infer<typeof updateSaleSchema>;
export type ListSalesInput = z.infer<typeof listSalesSchema>;
export type ReportInput = z.infer<typeof reportSchema>;
