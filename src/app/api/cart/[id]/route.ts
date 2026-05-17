import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/auth-middleware";
import { ok, badRequest, notFound, serverError } from "@/lib/api-response";

const updateSchema = z.object({
  quantity: z.number().int().min(1),
});

export const PUT = withAuth(async (req, { params, user }) => {
  try {
    const { id } = await params;
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten());

    const item = await prisma.cartItem.findFirst({
      where: { id, userId: user.userId },
      include: { product: true },
    });
    if (!item) return notFound("Cart item not found");
    if (item.product.stockQty < parsed.data.quantity) return badRequest("Insufficient stock");

    const updated = await prisma.cartItem.update({
      where: { id },
      data: { quantity: parsed.data.quantity },
      include: { product: true },
    });

    return ok(updated);
  } catch (err) {
    console.error(err);
    return serverError();
  }
});

export const DELETE = withAuth(async (_req, { params, user }) => {
  try {
    const { id } = await params;

    const item = await prisma.cartItem.findFirst({ where: { id, userId: user.userId } });
    if (!item) return notFound("Cart item not found");

    await prisma.cartItem.delete({ where: { id } });
    return ok({ message: "Item removed" });
  } catch (err) {
    console.error(err);
    return serverError();
  }
});
