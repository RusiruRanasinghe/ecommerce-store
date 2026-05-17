import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { withAuth } from "@/lib/auth-middleware";
import { ok, badRequest, serverError } from "@/lib/api-response";

export const GET = withAuth(async (_req, { user }) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: user.userId },
      include: {
        orderItems: {
          include: { product: { select: { name: true, images: true } } },
        },
        address: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return ok(orders);
  } catch (err) {
    console.error(err);
    return serverError();
  }
});

export const POST = withAuth(async (req, { user }) => {
  try {
    const { addressId } = await req.json();

    const cartItems = await prisma.cartItem.findMany({
      where: { userId: user.userId },
      include: { product: true },
    });

    if (cartItems.length === 0) return badRequest("Cart is empty");

    // Validate stock atomically
    for (const item of cartItems) {
      if (!item.product.isActive) return badRequest(`${item.product.name} is no longer available`);
      if (item.product.stockQty < item.quantity)
        return badRequest(`Insufficient stock for ${item.product.name}`);
    }

    const lineItems = cartItems.map((item) => ({
      price_data: {
        currency: "usd",
        product_data: {
          name: item.product.name,
          images: item.product.images.slice(0, 1),
        },
        unit_amount: Math.round(Number(item.product.price) * 100),
      },
      quantity: item.quantity,
    }));

    const total = cartItems.reduce(
      (sum, item) => sum + Number(item.product.price) * item.quantity,
      0
    );

    // Create pending order
    const order = await prisma.order.create({
      data: {
        userId: user.userId,
        addressId: addressId ?? null,
        total,
        status: "PENDING",
        orderItems: {
          create: cartItems.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.product.price,
          })),
        },
      },
    });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/orders/${order.id}?success=true`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/cart`,
      metadata: { orderId: order.id, userId: user.userId },
    });

    // Store session ID on order
    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: session.id },
    });

    return ok({ url: session.url, orderId: order.id });
  } catch (err) {
    console.error(err);
    return serverError();
  }
});
