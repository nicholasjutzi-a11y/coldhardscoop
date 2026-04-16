import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SearchBar } from "@/components/ui/SearchBar";
import { ProductCard } from "@/components/product/ProductCard";
import type { Product, TieredScores } from "@/types/database";

interface SearchPageProps {
  searchParams: Promise<{ q?: string; tag?: string }>;
}

// Search results page — always fresh so results aren't stale.
export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const query = params.q ?? params.tag ?? "";
  return {
    title: query ? `"${query}" — Cold Hard Scoop` : "Browse — Cold Hard Scoop",
  };
}

function computeStats(scores: TieredScores | undefined): { avgRating: number | null; reviewCount: number } {
  if (!scores) return { avgRating: null, reviewCount: 0 };
  const counts = [scores.anonymous_count ?? 0, scores.member_count ?? 0, scores.professional_count ?? 0];
  const avgs = [scores.anonymous_avg ?? 0, scores.member_avg ?? 0, scores.professional_avg ?? 0];
  const reviewCount = counts.reduce((a, b) => a + b, 0);
  if (reviewCount === 0) return { avgRating: null, reviewCount: 0 };
  const weightedSum = counts.reduce((acc, count, i) => acc + count * avgs[i], 0);
  return { avgRating: weightedSum / reviewCount, reviewCount };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const tagFilter = params.tag?.trim() ?? "";

  const supabase = await createClient();
  let products: Product[] = [];

  if (tagFilter) {
    // Tag filter: find products that have the specified tag
    const { data: tagData } = await supabase
      .from("tags")
      .select("id")
      .eq("name", tagFilter)
      .single();

    if (tagData) {
      const { data } = await supabase
        .from("product_tags")
        .select("products(*)")
        .eq("tag_id", tagData.id)
        .limit(50);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      products = (data?.map((row: any) => row.products).filter(Boolean) as unknown as Product[]) ?? [];
    }
  } else if (query) {
    // Full-text search using PostgreSQL's built-in tsvector search
    const { data } = await supabase
      .from("products")
      .select("*")
      .textSearch("search_vector", query, { type: "websearch" })
      .limit(50);

    products = data ?? [];
  } else {
    // No query — show all products sorted by newest
    const { data } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    products = data ?? [];
  }

  // Fetch tiered scores for the displayed products in one query
  const productIds = products.map((p) => p.id);
  const { data: scoresData } = productIds.length > 0
    ? await supabase.from("product_tiered_scores").select("*").in("product_id", productIds)
    : { data: [] };

  const scoreMap = new Map((scoresData ?? []).map((s) => [s.product_id!, s]));

  const heading = tagFilter
    ? `Tag: "${tagFilter}"`
    : query
    ? `Results for "${query}"`
    : "All Products";

  return (
    <div className="space-y-6">
      {/* Search bar */}
      <div className="max-w-xl">
        <SearchBar initialQuery={query} />
      </div>

      {/* Heading + count */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">{heading}</h1>
        <p className="text-sm text-gray-500">
          {products.length} {products.length === 1 ? "product" : "products"}
        </p>
      </div>

      {/* Results */}
      {products.length === 0 ? (
        <div className="text-center py-16 bg-blue-50 rounded-xl border border-dashed border-blue-200">
          <p className="text-4xl mb-3">🔍</p>
          <p className="font-semibold text-gray-700">No products found</p>
          <p className="text-sm text-gray-500 mt-1 mb-4">
            Try a different search term, or add this product yourself.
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
    </div>
  );
}
