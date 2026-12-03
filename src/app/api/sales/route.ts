import { revalidatePath } from "next/cache";
import { readJson, withApiSession } from "@/lib/api";
import { createSale, listSales } from "@/services/sales.service";
import { createSaleSchema, listSalesSchema } from "@/validators/sales";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const query = listSalesSchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    return Response.json(await listSales(session.user.id, query));
  });
}

export function POST(request: Request) {
  return withApiSession(request, async (session) => {
    const input = createSaleSchema.parse(await readJson(request));
    const sale = await createSale(session.user.id, input);
    if (!sale) {
      return Response.json(
        { error: { code: "CHANNEL_NOT_FOUND", message: "Channel tidak tersedia." } },
        { status: 422 },
      );
    }
    revalidatePath("/dashboard");
    revalidatePath("/laporan");
    revalidatePath("/transaksi");
    return Response.json({ data: sale }, { status: 201 });
  });
}
