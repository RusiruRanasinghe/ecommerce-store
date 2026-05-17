import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/auth-middleware";
import { ok, forbidden, notFound, serverError } from "@/lib/api-response";

export const GET = withAuth(async (_req, { params, user }) => {
  try {
    const { id } = await params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        orderItems: {
          include: { product: { select: { id: true, name: true, images: true } } },
        },
        address: true,
      },
    });

    if (!order) return notFound("Order not found");
    if (order.userId !== user.userId && user.role !== "ADMIN") return forbidden();

    return ok(order);
  } catch (err) {
    console.error(err);
    return serverError();
  }
});

export const DELETE = withAuth(async (_req, { params, user }) => {
  try {
    const { id } = await params;

    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) return notFound("Order not found");
    if (order.userId !== user.userId) return forbidden();
    if (order.status !== "PENDING") {
      return notFound("Only pending orders can be cancelled");
    }

    await prisma.order.update({ where: { id }, data: { status: "CANCELLED" } });
    return ok({ message: "Order cancelled" });
  } catch (err) {
    console.error(err);
    return serverError();
  }
});
