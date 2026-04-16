"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

// Invisible component — fires once on mount to increment the product's view count.
// Lives client-side so it runs on every real page visit, not just cache misses.
export function ViewCounter({ productId }: { productId: string }) {
  useEffect(() => {
    const supabase = createClient();
    supabase.rpc("increment_view_count", { p_product_id: productId });
  }, [productId]);

  return null;
}
