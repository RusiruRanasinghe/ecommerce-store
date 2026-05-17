import { prisma } from "@/lib/prisma";
import { withAdmin } from "@/lib/auth-middleware";
import { ok, serverError } from "@/lib/api-response";

export const GET = withAdmin(async () => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalRevenue,
      ordersToday,
      ordersThisMonth,
      totalOrders,
      totalUsers,
      lowStockProducts,
      recentOrders,
    ] = await Promise.all([
      prisma.order.aggregate({
        where: { status: { in: ["PAID", "SHIPPED", "DELIVERED"] } },
        _sum: { total: true },
      }),
      prisma.order.count({ where: { createdAt: { gte: startOfToday } } }),
      prisma.order.count({ where: { createdAt: { gte: startOfMonth } } }),
      prisma.order.count(),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.product.findMany({
        where: { isActive: true, stockQty: { lte: 5 } },
        select: { id: true, name: true, stockQty: true },
        orderBy: { stockQty: "asc" },
        take: 10,
      }),
      prisma.order.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: { user: { select: { name: true, email: true } } },
      }),
    ]);

    return ok({
      totalRevenue: Number(totalRevenue._sum.total ?? 0).toFixed(2),
      ordersToday,
      ordersThisMonth,
      totalOrders,
      totalUsers,
      lowStockProducts,
      recentOrders,
    });
  } catch (err) {
    console.error(err);
    return serverError();
  }
});
