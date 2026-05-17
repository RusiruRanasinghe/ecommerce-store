import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/auth-middleware";
import { created, badRequest, conflict, notFound, serverError } from "@/lib/api-response";

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  body: z.string().max(2000).optional(),
});

export const POST = withAuth(async (req: NextRequest, { params, user }) => {
  try {
    const { id: productId } = await params;
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten());

    const product = await prisma.product.findUnique({ where: { id: productId, isActive: true } });
    if (!product) return notFound("Product not found");

    const existing = await prisma.review.findUnique({
      where: { userId_productId: { userId: user.userId, productId } },
    });
    if (existing) return conflict("You have already reviewed this product");

    const review = await prisma.review.create({
      data: { userId: user.userId, productId, ...parsed.data },
      include: { user: { select: { name: true } } },
    });

    return created(review);
  } catch (err) {
    console.error(err);
    return serverError();
  }
});
