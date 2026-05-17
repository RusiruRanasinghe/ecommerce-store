import Link from "next/link";

export default function HomePage() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-24 text-center">
      <h1 className="text-5xl font-bold tracking-tight mb-6">Welcome to MyStore</h1>
      <p className="text-xl text-gray-500 mb-10 max-w-xl mx-auto">
        Discover our curated collection of quality products, delivered to your door.
      </p>
      <Link
        href="/products"
        className="inline-block bg-black text-white px-8 py-4 rounded-xl text-lg font-medium hover:bg-gray-800 transition-colors"
      >
        Shop Now
      </Link>
    </div>
  );
}
