import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { SearchBar } from "@/components/ui/SearchBar";
import type { Product } from "@/types/database";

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
        <div className="text-center py-16 bg-amber-50 rounded-xl border border-dashed border-amber-200">
          <p className="text-4xl mb-3">🔍</p>
          <p className="font-semibold text-gray-700">No products found</p>
          <p className="text-sm text-gray-500 mt-1 mb-4">
            Try a different search term, or add this product yourself.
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
            <Link
              key={product.id}
              href={`/product/${product.id}`}
              className="group bg-white rounded-xl border border-gray-100 shadow-sm
                         hover:shadow-md hover:border-amber-200 transition-all p-4 flex flex-col gap-3"
            >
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
              <div>
                <p className="text-xs font-medium text-amber-600 uppercase tracking-wide">
                  {product.brand}
                </p>
                <p className="text-sm font-semibold text-gray-800 mt-0.5 leading-snug line-clamp-2">
                  {product.name}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
