import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SearchBar } from "@/components/ui/SearchBar";
import { ProductCard } from "@/components/product/ProductCard";
import type { Product, TieredScores } from "@/types/database";

// Homepage — always fresh (no caching) so new products appear immediately.
export const dynamic = "force-dynamic";

function computeStats(scores: TieredScores | undefined): { avgRating: number | null; reviewCount: number } {
  if (!scores) return { avgRating: null, reviewCount: 0 };
  const counts = [scores.anonymous_count ?? 0, scores.member_count ?? 0, scores.professional_count ?? 0];
  const avgs = [scores.anonymous_avg ?? 0, scores.member_avg ?? 0, scores.professional_avg ?? 0];
  const reviewCount = counts.reduce((a, b) => a + b, 0);
  if (reviewCount === 0) return { avgRating: null, reviewCount: 0 };
  const weightedSum = counts.reduce((acc, count, i) => acc + count * avgs[i], 0);
  return { avgRating: weightedSum / reviewCount, reviewCount };
}

export default async function HomePage() {
  const supabase = await createClient();

  const { data: recentProducts } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(12);

  const products: Product[] = recentProducts ?? [];

  // Fetch tiered scores for the displayed products in one query
  const productIds = products.map((p) => p.id);
  const { data: scoresData } = productIds.length > 0
    ? await supabase.from("product_tiered_scores").select("*").in("product_id", productIds)
    : { data: [] };

  const scoreMap = new Map((scoresData ?? []).map((s) => [s.product_id!, s]));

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
            className="text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            Browse all →
          </Link>
        </div>

        {products.length === 0 ? (
          <div className="text-center py-16 bg-blue-50 rounded-xl border border-dashed border-blue-200">
            <p className="text-4xl mb-3">🍨</p>
            <p className="font-semibold text-gray-700">No products yet</p>
            <p className="text-sm text-gray-500 mt-1 mb-4">
              Be the first to add an ice cream to the catalog.
            </p>
            <Link
              href="/submit"
              className="inline-block bg-blue-700 text-white px-4 py-2 rounded-lg
                         text-sm font-medium hover:bg-blue-800 transition-colors"
            >
              Add a Product
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {products.map((product) => {
              const { avgRating, reviewCount } = computeStats(scoreMap.get(product.id));
              return (
                <ProductCard
                  key={product.id}
                  product={product}
                  avgRating={avgRating}
                  reviewCount={reviewCount}
                />
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
