import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { sendOrderConfirmation } from "@/lib/email";

export const config = { api: { bodyParser: false } };

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature")!;

  let event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const orderId = session.metadata?.orderId;
    const userId = session.metadata?.userId;

    if (!orderId || !userId) {
      console.error("Missing metadata in webhook");
      return NextResponse.json({ error: "Missing metadata" }, { status: 400 });
    }

    try {
      // Update order status and decrement stock atomically
      const order = await prisma.$transaction(async (tx) => {
        const order = await tx.order.update({
          where: { id: orderId },
          data: { status: "PAID" },
          include: {
            orderItems: { include: { product: true } },
            user: true,
          },
        });

        // Decrement stock for each item
        for (const item of order.orderItems) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stockQty: { decrement: item.quantity } },
          });
        }

        // Clear cart
        await tx.cartItem.deleteMany({ where: { userId } });

        return order;
      });

      // Send confirmation email
      await sendOrderConfirmation({
        to: order.user.email,
        name: order.user.name ?? "Customer",
        orderId: order.id,
        total: `$${Number(order.total).toFixed(2)}`,
        items: order.orderItems.map((item) => ({
          name: item.product.name,
          quantity: item.quantity,
          price: `$${Number(item.unitPrice).toFixed(2)}`,
        })),
      });
    } catch (err) {
      console.error("Error processing webhook:", err);
      return NextResponse.json({ error: "Processing failed" }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true });
}
