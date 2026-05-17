"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuthStore } from "@/store/auth";
import { useCartStore } from "@/store/cart";
import { api } from "@/lib/api-client";

export default function Navbar() {
  const { user, clearAuth } = useAuthStore();
  const itemCount = useCartStore((s) => s.itemCount());
  const router = useRouter();

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  async function handleLogout() {
    await api.post("/auth/logout");
    clearAuth();
    router.push("/");
  }

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        
        <Link href="/" className="text-xl font-bold tracking-tight">
          MyStore
        </Link>

        <div className="flex items-center gap-6">

          <Link href="/products" className="text-sm text-gray-600 hover:text-black transition-colors">
            Products
          </Link>

          <Link href="/cart" className="relative text-sm text-gray-600 hover:text-black transition-colors">
            Cart

            {/* ✅ FIX: prevent hydration mismatch */}
            {mounted && itemCount > 0 && (
              <span className="absolute -top-2 -right-3 bg-black text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                {itemCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-4">
              
              {user.role === "ADMIN" && (
                <Link href="/admin" className="text-sm text-blue-600 hover:text-blue-800">
                  Admin
                </Link>
              )}

              <Link href="/orders" className="text-sm text-gray-600 hover:text-black">
                Orders
              </Link>

              <button
                onClick={handleLogout}
                className="text-sm text-gray-600 hover:text-black transition-colors"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <Link href="/login" className="text-sm text-gray-600 hover:text-black">
                Login
              </Link>

              <Link
                href="/register"
                className="text-sm bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors"
              >
                Sign Up
              </Link>
            </div>
          )}

        </div>
      </div>
    </nav>
  );
}