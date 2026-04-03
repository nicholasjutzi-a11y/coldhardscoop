"use server";

import { createClient } from "@/lib/supabase/server";
import { canonicalizeUrl } from "@/lib/utils/url-validators";

interface SubmitProductInput {
  name: string;
  brand: string;
  retailer_url: string;
  manufacturer_desc?: string;
  image_url?: string;
  captchaToken?: string;
}

// Server Action: inserts a new product into the database.
// Runs on the server — never exposes database credentials to the browser.
export async function submitProduct(
  input: SubmitProductInput
): Promise<{ error?: string; productId?: string }> {
  const supabase = await createClient();

  // Verify the user is authenticated (anonymous counts)
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: "You must be logged in to submit a product." };
  }

  // Validate Cloudflare Turnstile token if CAPTCHA is enabled.
  // Enabled by setting TURNSTILE_SECRET_KEY in the environment.
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  if (turnstileSecret) {
    if (!input.captchaToken) {
      return { error: "Security check required. Please complete the CAPTCHA." };
    }
    const verifyRes = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret: turnstileSecret, response: input.captchaToken }),
    });
    const verifyData = (await verifyRes.json()) as { success: boolean };
    if (!verifyData.success) {
      return { error: "Security check failed. Please try again." };
    }
  }

  // Canonicalize the URL (already validated client-side, but re-validate server-side too)
  const canonical = canonicalizeUrl(input.retailer_url);
  if (!canonical) {
    return { error: "Invalid retailer URL." };
  }

  // Insert the product
  const { data: product, error: productError } = await supabase
    .from("products")
    .insert({
      name: input.name.trim(),
      brand: input.brand.trim(),
      manufacturer_desc: input.manufacturer_desc?.trim() || null,
      image_url: input.image_url?.trim() || null,
    })
    .select("id")
    .single();

  if (productError || !product) {
    console.error("Product insert error:", productError);
    return { error: "Failed to save the product. Please try again." };
  }

  // Insert the retailer link
  const { error: linkError } = await supabase.from("retailer_links").insert({
    product_id: product.id,
    retailer_name: canonical.retailer,
    canonical_url: canonical.canonicalUrl,
  });

  if (linkError) {
    console.error("Retailer link insert error:", linkError);
    // Product was created — don't fail the whole submission, just log the issue
  }

  return { productId: product.id };
}
