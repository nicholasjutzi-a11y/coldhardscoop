import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProductIdentity } from "@/components/product/ProductIdentity";
import { TieredScoreDisplay } from "@/components/product/TieredScoreDisplay";
import { NutritionFactsLabel } from "@/components/product/NutritionFactsLabel";
import { TaxonomyAndIngredients } from "@/components/product/TaxonomyAndIngredients";
import { ReviewOrchestrator } from "@/components/product/ReviewOrchestrator";
import type { Tag, UserTier } from "@/types/database";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

// Product pages are cached for 60 seconds to balance freshness with performance.
export const revalidate = 60;

export async function generateMetadata({ params }: ProductPageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: product } = await supabase
    .from("products")
    .select("name, brand, manufacturer_desc, image_url")
    .eq("id", id)
    .single();

  if (!product) return { title: "Product Not Found" };

  const title = `${product.name} by ${product.brand}`;
  const description = product.manufacturer_desc
    ?? `Read community reviews of ${product.name} by ${product.brand} on Cold Hard Scoop.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      ...(product.image_url ? { images: [{ url: product.image_url, width: 400, height: 400 }] } : {}),
    },
    twitter: {
      card: product.image_url ? "summary_large_image" : "summary",
      title,
      description,
      ...(product.image_url ? { images: [product.image_url] } : {}),
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  // Fetch all product data in parallel for speed
  const [
    productResult,
    nutritionResult,
    tagsResult,
    retailerLinksResult,
    tieredScoresResult,
    profileResult,
  ] = await Promise.all([
    supabase.from("products").select("*").eq("id", id).single(),
    supabase.from("nutrition_facts").select("*").eq("product_id", id).single(),
    supabase
      .from("product_tags")
      .select("tags(*)")
      .eq("product_id", id),
    supabase.from("retailer_links").select("*").eq("product_id", id),
    supabase
      .from("product_tiered_scores")
      .select("*")
      .eq("product_id", id)
      .single(),
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return null;
      return supabase.from("profiles").select("user_tier").eq("id", user.id).single();
    }),
  ]);

  if (!productResult.data) {
    notFound();
  }

  const product = productResult.data;
  const nutritionFacts = nutritionResult.data ?? null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tags: Tag[] = (tagsResult.data?.map((row: any) => row.tags).filter(Boolean) as unknown as Tag[]) ?? [];
  const retailerLinks = retailerLinksResult.data ?? [];
  const tieredScores = tieredScoresResult.data ?? null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const userTier: UserTier = (profileResult as any)?.data?.user_tier ?? "anonymous";

  return (
    <div className="space-y-6">
      {/* Product header */}
      <ProductIdentity product={product} retailerLinks={retailerLinks} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left column */}
        <div className="space-y-6">
          <TieredScoreDisplay scores={tieredScores} />
          <TaxonomyAndIngredients tags={tags} />
        </div>

        {/* Right column */}
        <div className="space-y-6">
          <NutritionFactsLabel facts={nutritionFacts} />
        </div>
      </div>

      {/* Full-width reviews section */}
      <ReviewOrchestrator productId={product.id} userTier={userTier} />
    </div>
  );
}
