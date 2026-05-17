"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useCartStore } from "@/store/cart";
import { useAuthStore } from "@/store/auth";
import { useState, use } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface Review {
  id: string;
  rating: number;
  body: string | null;
  createdAt: string;
  user: { name: string | null };
}

interface Product {
  id: string;
  name: string;
  description: string;
  price: string;
  images: string[];
  stockQty: number;
  isActive: boolean;
  category: { name: string; slug: string };
  reviews: Review[];
  _count: { reviews: number };
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const addItem = useCartStore((s) => s.addItem);
  const { user } = useAuthStore();
  const router = useRouter();
  const [selectedImage, setSelectedImage] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, body: "" });
  const [submittingReview, setSubmittingReview] = useState(false);

  const { data: product, isLoading, refetch } = useQuery<Product>({
    queryKey: ["product", id],
    queryFn: () => api.get(`/products/${id}`).then((r) => r.data.data),
  });

  function handleAddToCart() {
    if (!product) return;
    addItem({
      productId: product.id,
      name: product.name,
      price: Number(product.price),
      images: product.images,
      quantity: qty,
      stockQty: product.stockQty,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) { router.push("/login"); return; }
    setSubmittingReview(true);
    try {
      await api.post(`/products/${id}/reviews`, reviewForm);
      setReviewForm({ rating: 5, body: "" });
      refetch();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingReview(false);
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div className="space-y-4">
            <div className="aspect-square bg-gray-100 rounded-2xl animate-pulse" />
            <div className="flex gap-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="w-20 h-20 bg-gray-100 rounded-lg animate-pulse" />
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <div className="h-8 bg-gray-100 rounded animate-pulse w-3/4" />
            <div className="h-6 bg-gray-100 rounded animate-pulse w-1/4" />
            <div className="h-32 bg-gray-100 rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold mb-4">Product not found</h1>
        <Link href="/products" className="text-black underline">Back to products</Link>
      </div>
    );
  }

  const avgRating =
    product.reviews.length > 0
      ? product.reviews.reduce((s, r) => s + r.rating, 0) / product.reviews.length
      : null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      {/* Breadcrumb */}
      <nav className="text-sm text-gray-500 mb-8 flex gap-2">
        <Link href="/products" className="hover:text-black">Products</Link>
        <span>/</span>
        <span className="text-gray-400">{product.category.name}</span>
        <span>/</span>
        <span className="text-gray-900 font-medium truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-16">
        {/* Images */}
        <div className="space-y-4">
          <div className="relative aspect-square bg-gray-100 rounded-2xl overflow-hidden">
            {product.images[selectedImage] ? (
              <Image
                src={product.images[selectedImage]}
                alt={product.name}
                fill
                className="object-cover"
                priority
              />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-300 text-6xl">📦</div>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImage(i)}
                  className={`relative w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden border-2 transition-colors ${
                    selectedImage === i ? "border-black" : "border-transparent"
                  }`}
                >
                  <Image src={img} alt={`${product.name} ${i + 1}`} fill className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <p className="text-sm text-gray-400 mb-2">{product.category.name}</p>
          <h1 className="text-3xl font-bold mb-3">{product.name}</h1>

          {avgRating !== null && (
            <div className="flex items-center gap-2 mb-4">
              <div className="flex">
                {[1, 2, 3, 4, 5].map((s) => (
                  <span key={s} className={s <= Math.round(avgRating) ? "text-yellow-400" : "text-gray-200"}>
                    ★
                  </span>
                ))}
              </div>
              <span className="text-sm text-gray-500">
                {avgRating.toFixed(1)} ({product._count.reviews} review{product._count.reviews !== 1 ? "s" : ""})
              </span>
            </div>
          )}

          <p className="text-3xl font-bold mb-6">${Number(product.price).toFixed(2)}</p>

          <p className="text-gray-600 leading-relaxed mb-8">{product.description}</p>

          {/* Stock */}
          <p className={`text-sm font-medium mb-6 ${product.stockQty === 0 ? "text-red-500" : product.stockQty <= 5 ? "text-orange-500" : "text-green-600"}`}>
            {product.stockQty === 0
              ? "Out of stock"
              : product.stockQty <= 5
              ? `Only ${product.stockQty} left!`
              : `In stock (${product.stockQty} available)`}
          </p>

          {/* Quantity + Add to Cart */}
          {product.stockQty > 0 && (
            <div className="flex items-center gap-4">
              <div className="flex items-center border border-gray-200 rounded-lg">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-11 flex items-center justify-center text-lg hover:bg-gray-50 rounded-l-lg"
                >
                  −
                </button>
                <span className="w-10 text-center font-medium">{qty}</span>
                <button
                  onClick={() => setQty((q) => Math.min(product.stockQty, q + 1))}
                  className="w-10 h-11 flex items-center justify-center text-lg hover:bg-gray-50 rounded-r-lg"
                >
                  +
                </button>
              </div>
              <button
                onClick={handleAddToCart}
                className={`flex-1 py-3 rounded-xl font-medium transition-all ${
                  added
                    ? "bg-green-600 text-white"
                    : "bg-black text-white hover:bg-gray-800"
                }`}
              >
                {added ? "✓ Added to Cart" : "Add to Cart"}
              </button>
            </div>
          )}

          <Link
            href="/cart"
            className="block mt-3 text-center text-sm text-gray-500 hover:text-black underline"
          >
            View Cart
          </Link>
        </div>
      </div>

      {/* Reviews */}
      <div className="border-t border-gray-100 pt-12">
        <h2 className="text-2xl font-bold mb-8">
          Reviews {product._count.reviews > 0 && `(${product._count.reviews})`}
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Review list */}
          <div className="lg:col-span-2 space-y-6">
            {product.reviews.length === 0 ? (
              <p className="text-gray-400">No reviews yet. Be the first!</p>
            ) : (
              product.reviews.map((review) => (
                <div key={review.id} className="border-b border-gray-100 pb-6">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-medium">{review.user.name ?? "Anonymous"}</p>
                    <p className="text-xs text-gray-400">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex mb-2">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <span key={s} className={s <= review.rating ? "text-yellow-400" : "text-gray-200"}>
                        ★
                      </span>
                    ))}
                  </div>
                  {review.body && <p className="text-gray-600 text-sm">{review.body}</p>}
                </div>
              ))
            )}
          </div>

          {/* Write review */}
          <div className="bg-gray-50 rounded-2xl p-6 h-fit">
            <h3 className="font-bold mb-4">Write a Review</h3>
            {!user ? (
              <p className="text-sm text-gray-500">
                <Link href="/login" className="text-black underline">Sign in</Link> to leave a review.
              </p>
            ) : (
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Rating</label>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setReviewForm((f) => ({ ...f, rating: s }))}
                        className={`text-2xl transition-colors ${
                          s <= reviewForm.rating ? "text-yellow-400" : "text-gray-200 hover:text-yellow-200"
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Comment (optional)</label>
                  <textarea
                    value={reviewForm.body}
                    onChange={(e) => setReviewForm((f) => ({ ...f, body: e.target.value }))}
                    rows={4}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black resize-none"
                    placeholder="Share your experience..."
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full bg-black text-white py-2.5 rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors disabled:opacity-60"
                >
                  {submittingReview ? "Submitting..." : "Submit Review"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
