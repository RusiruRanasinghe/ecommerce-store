import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/auth-middleware";
import { ok, badRequest, notFound, serverError } from "@/lib/api-response";

export const GET = withAuth(async (_req, { user }) => {
  try {
    const cartItems = await prisma.cartItem.findMany({
      where: { userId: user.userId },
      include: {
        product: {
          select: { id: true, name: true, price: true, images: true, stockQty: true, isActive: true },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const total = cartItems.reduce(
      (sum, item) => sum + Number(item.product.price) * item.quantity,
      0
    );

    return ok({ items: cartItems, total: total.toFixed(2) });
  } catch (err) {
    console.error(err);
    return serverError();
  }
});

const addToCartSchema = z.object({
  productId: z.string(),
  quantity: z.number().int().positive().default(1),
});

export const POST = withAuth(async (req, { user }) => {
  try {
    const body = await req.json();
    const parsed = addToCartSchema.safeParse(body);
    if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten());

    const { productId, quantity } = parsed.data;

    const product = await prisma.product.findUnique({
      where: { id: productId, isActive: true },
    });
    if (!product) return notFound("Product not found");
    if (product.stockQty < quantity) return badRequest("Insufficient stock");

    const cartItem = await prisma.cartItem.upsert({
      where: { userId_productId: { userId: user.userId, productId } },
      update: { quantity: { increment: quantity } },
      create: { userId: user.userId, productId, quantity },
      include: { product: true },
    });

    return ok(cartItem);
  } catch (err) {
    console.error(err);
    return serverError();
  }
});
