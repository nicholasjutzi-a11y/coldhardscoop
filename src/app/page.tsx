import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { SearchBar } from "@/components/ui/SearchBar";
import type { Product } from "@/types/database";

// Homepage — always fresh (no caching) so new products appear immediately.
export const dynamic = "force-dynamic";

function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      href={`/product/${product.id}`}
      className="group bg-white rounded-xl border border-gray-100 shadow-sm
                 hover:shadow-md hover:border-amber-200 transition-all p-4 flex flex-col gap-3"
    >
      {/* Image */}
      <div className="aspect-square bg-amber-50 rounded-lg flex items-center justify-center overflow-hidden">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            width={160}
            height={160}
            className="object-contain group-hover:scale-105 transition-transform"
          />
        ) : (
          <span className="text-5xl">🍦</span>
        )}
      </div>

      {/* Name + Brand */}
      <div>
        <p className="text-xs font-medium text-amber-600 uppercase tracking-wide">
          {product.brand}
        </p>
        <p className="text-sm font-semibold text-gray-800 mt-0.5 leading-snug line-clamp-2">
          {product.name}
        </p>
      </div>
    </Link>
  );
}

export default async function HomePage() {
  const supabase = await createClient();

  const { data: recentProducts } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(12);

  const products: Product[] = recentProducts ?? [];

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="text-center py-8">
        <h1 className="text-4xl font-black text-gray-900 mb-3">
          🍦 Cold Hard Scoop
        </h1>
        <p className="text-lg text-gray-500 mb-8 max-w-lg mx-auto">
          Honest ice cream reviews from real people. Find out what&apos;s actually worth buying.
        </p>
        <div className="max-w-xl mx-auto">
          <SearchBar />
        </div>
      </section>

      {/* Recent Products */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Recently Added</h2>
          <Link
            href="/search"
            className="text-sm text-amber-600 hover:text-amber-800 font-medium"
          >
            Browse all →
          </Link>
        </div>

        {products.length === 0 ? (
          <div className="text-center py-16 bg-amber-50 rounded-xl border border-dashed border-amber-200">
            <p className="text-4xl mb-3">🍨</p>
            <p className="font-semibold text-gray-700">No products yet</p>
            <p className="text-sm text-gray-500 mt-1 mb-4">
              Be the first to add an ice cream to the catalog.
            </p>
            <Link
              href="/submit"
              className="inline-block bg-amber-500 text-white px-4 py-2 rounded-lg
                         text-sm font-medium hover:bg-amber-600 transition-colors"
            >
              Add a Product
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
