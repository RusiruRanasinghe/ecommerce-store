import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withAdmin } from "@/lib/auth-middleware";
import { ok, badRequest, notFound, serverError } from "@/lib/api-response";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const product = await prisma.product.findUnique({
      where: { id, isActive: true },
      include: {
        category: { select: { name: true, slug: true } },
        reviews: {
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 20,
        },
        _count: { select: { reviews: true } },
      },
    });

    if (!product) return notFound("Product not found");
    return ok(product);
  } catch (err) {
    console.error(err);
    return serverError();
  }
}

const updateProductSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
  price: z.number().positive().optional(),
  stockQty: z.number().int().min(0).optional(),
  images: z.array(z.string().url()).optional(),
  categoryId: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const PUT = withAdmin(async (req, { params }) => {
  try {
    const { id } = await params;
    const body = await req.json();
    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten());

    const product = await prisma.product.update({
      where: { id },
      data: parsed.data,
      include: { category: true },
    });

    return ok(product);
  } catch (err) {
    console.error(err);
    return serverError();
  }
});

export const DELETE = withAdmin(async (_req, { params }) => {
  try {
    const { id } = await params;
    // Soft delete
    await prisma.product.update({
      where: { id },
      data: { isActive: false },
    });
    return ok({ message: "Product deactivated" });
  } catch (err) {
    console.error(err);
    return serverError();
  }
});
