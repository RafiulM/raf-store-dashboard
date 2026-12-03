import { revalidatePath } from "next/cache";
import { withApiSession } from "@/lib/api";
import { deleteSale, getSale, updateSale } from "@/services/sales.service";
import { saleIdSchema, updateSaleSchema } from "@/validators/sales";

export const runtime = "nodejs";

const notFound = () =>
  Response.json(
    { error: { code: "NOT_FOUND", message: "Transaksi tidak ditemukan." } },
    { status: 404 },
  );

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return withApiSession(request, async (session) => {
    const id = saleIdSchema.parse((await params).id);
    const sale = await getSale(session.user.id, id);
    return sale ? Response.json({ data: sale }) : notFound();
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return withApiSession(request, async (session) => {
    const id = saleIdSchema.parse((await params).id);
    const input = updateSaleSchema.parse(await request.json());
    const sale = await updateSale(session.user.id, id, input);
    if (!sale) return notFound();
    revalidatePath("/dashboard");
    revalidatePath("/laporan");
    revalidatePath("/transaksi");
    return Response.json({ data: sale });
  });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return withApiSession(request, async (session) => {
    const id = saleIdSchema.parse((await params).id);
    const deleted = await deleteSale(session.user.id, id);
    if (!deleted) return notFound();
    revalidatePath("/dashboard");
    revalidatePath("/laporan");
    revalidatePath("/transaksi");
    return new Response(null, { status: 204 });
  });
}
