import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withAdmin } from "@/lib/auth-middleware";
import { ok, badRequest, notFound, serverError } from "@/lib/api-response";

const updateStatusSchema = z.object({
  status: z.enum(["PENDING", "PAID", "SHIPPED", "DELIVERED", "CANCELLED"]),
});

export const PUT = withAdmin(async (req: NextRequest, { params }) => {
  try {
    const { id } = await params;
    const body = await req.json();
    const parsed = updateStatusSchema.safeParse(body);
    if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten());

    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) return notFound("Order not found");

    const updated = await prisma.order.update({
      where: { id },
      data: { status: parsed.data.status },
      include: { user: { select: { name: true, email: true } } },
    });

    return ok(updated);
  } catch (err) {
    console.error(err);
    return serverError();
  }
});
