"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth";
import { use } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  PAID: "bg-blue-100 text-blue-800",
  SHIPPED: "bg-purple-100 text-purple-800",
  DELIVERED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-800",
};

const STATUS_STEPS = ["PENDING", "PAID", "SHIPPED", "DELIVERED"];

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const justPaid = searchParams.get("success") === "true";

  useEffect(() => {
    if (!user) router.push("/login");
  }, [user, router]);

  const { data: order, isLoading } = useQuery({
    queryKey: ["order", id],
    queryFn: () => api.get(`/orders/${id}`).then((r) => r.data.data),
    enabled: !!user,
    refetchInterval: justPaid && order?.status === "PENDING" ? 3000 : false,
  });

  const cancelMutation = useMutation({
    mutationFn: () => api.delete(`/orders/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order", id] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });

  if (!user || isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-4">
        <div className="h-8 bg-gray-100 rounded animate-pulse w-1/3" />
        <div className="h-40 bg-gray-100 rounded-2xl animate-pulse" />
        <div className="h-64 bg-gray-100 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold mb-4">Order not found</h1>
        <Link href="/orders" className="text-black underline">Back to orders</Link>
      </div>
    );
  }

  const stepIndex = STATUS_STEPS.indexOf(order.status);

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      {/* Success banner */}
      {justPaid && order.status === "PAID" && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-4 mb-6 text-center">
          <p className="text-green-800 font-medium">🎉 Payment successful! Your order is confirmed.</p>
          <p className="text-green-600 text-sm mt-1">A confirmation email has been sent to you.</p>
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <Link href="/orders" className="text-sm text-gray-400 hover:text-black mb-2 block">
            ← Back to Orders
          </Link>
          <h1 className="text-2xl font-bold">
            Order #{order.id.slice(-8).toUpperCase()}
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Placed on{" "}
            {new Date(order.createdAt).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        <span className={`text-sm font-medium px-3 py-1 rounded-full ${STATUS_COLORS[order.status]}`}>
          {order.status}
        </span>
      </div>

      {/* Progress tracker */}
      {order.status !== "CANCELLED" && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-6">
          <div className="flex items-center justify-between relative">
            <div className="absolute top-4 left-0 right-0 h-0.5 bg-gray-200 -z-0" />
            <div
              className="absolute top-4 left-0 h-0.5 bg-black transition-all -z-0"
              style={{ width: `${(stepIndex / (STATUS_STEPS.length - 1)) * 100}%` }}
            />
            {STATUS_STEPS.map((step, i) => (
              <div key={step} className="flex flex-col items-center z-10">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${
                    i <= stepIndex
                      ? "bg-black border-black text-white"
                      : "bg-white border-gray-200 text-gray-400"
                  }`}
                >
                  {i < stepIndex ? "✓" : i + 1}
                </div>
                <p className="text-xs mt-2 font-medium text-gray-600 capitalize">
                  {step.toLowerCase()}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Items */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-6">
        <div className="p-6 border-b border-gray-100">
          <h2 className="font-bold text-lg">Items</h2>
        </div>
        <div className="divide-y divide-gray-50">
          {order.orderItems.map(
            (item: {
              id: string;
              quantity: number;
              unitPrice: string;
              product: { id: string; name: string; images: string[] };
            }) => (
              <div key={item.id} className="p-6 flex gap-4 items-center">
                <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                  {item.product.images[0] && (
                    <Image
                      src={item.product.images[0]}
                      alt={item.product.name}
                      fill
                      className="object-cover"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/products/${item.product.id}`}
                    className="font-medium hover:underline truncate block"
                  >
                    {item.product.name}
                  </Link>
                  <p className="text-sm text-gray-500">
                    ${Number(item.unitPrice).toFixed(2)} × {item.quantity}
                  </p>
                </div>
                <p className="font-bold">
                  ${(Number(item.unitPrice) * item.quantity).toFixed(2)}
                </p>
              </div>
            )
          )}
        </div>
        <div className="p-6 bg-gray-50 flex justify-between font-bold text-lg">
          <span>Total</span>
          <span>${Number(order.total).toFixed(2)}</span>
        </div>
      </div>

      {/* Shipping address */}
      {order.address && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-6">
          <h2 className="font-bold mb-3">Shipping Address</h2>
          <p className="text-gray-600 text-sm leading-relaxed">
            {order.address.line1}
            {order.address.line2 && <>, {order.address.line2}</>}
            <br />
            {order.address.city}, {order.address.postalCode}
            <br />
            {order.address.country}
          </p>
        </div>
      )}

      {/* Cancel button */}
      {order.status === "PENDING" && (
        <button
          onClick={() => {
            if (confirm("Are you sure you want to cancel this order?")) {
              cancelMutation.mutate();
            }
          }}
          disabled={cancelMutation.isPending}
          className="w-full border border-red-300 text-red-600 py-3 rounded-xl font-medium hover:bg-red-50 transition-colors disabled:opacity-60"
        >
          {cancelMutation.isPending ? "Cancelling..." : "Cancel Order"}
        </button>
      )}
    </div>
  );
}
