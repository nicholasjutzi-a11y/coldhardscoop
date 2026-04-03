"use client";

import { useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { isValidRetailerUrl, canonicalizeUrl } from "@/lib/utils/url-validators";
import { submitProduct } from "@/app/submit/actions";
import { TurnstileWidget } from "@/components/ui/TurnstileWidget";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? null;

const schema = z.object({
  name: z.string().min(1, "Product name is required"),
  brand: z.string().min(1, "Brand is required"),
  retailer_url: z
    .string()
    .min(1, "A retailer URL is required")
    .refine(isValidRetailerUrl, {
      message:
        "Please enter a valid product URL from Amazon, Walmart, Target, Costco, or Meijer.",
    }),
  manufacturer_desc: z.string().max(1000).optional(),
  image_url: z.string().url("Must be a valid image URL").optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

// Form for adding a new ice cream product to the catalog.
// Validates the retailer URL, then calls a Server Action to save the product.
export function ProductSubmitForm() {
  const [success, setSuccess] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const handleCaptchaToken = useCallback((token: string) => setCaptchaToken(token), []);
  const handleCaptchaExpire = useCallback(() => setCaptchaToken(null), []);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const retailerUrl = watch("retailer_url") ?? "";
  const canonicalized = isValidRetailerUrl(retailerUrl)
    ? canonicalizeUrl(retailerUrl)
    : null;

  async function onSubmit(values: FormValues) {
    setServerError(null);

    // If Turnstile is enabled and the user hasn't solved the challenge yet, block submission.
    if (TURNSTILE_SITE_KEY && !captchaToken) {
      setServerError("Please complete the security check before submitting.");
      return;
    }

    const result = await submitProduct({ ...values, captchaToken: captchaToken ?? undefined });
    if (result.error) {
      setServerError(result.error);
    } else {
      setSuccess(true);
      reset();
    }
  }

  if (success) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center">
        <p className="text-2xl mb-2">🎉</p>
        <p className="font-semibold text-green-800">Product added successfully!</p>
        <p className="text-sm text-green-700 mt-1">
          It&apos;s now available for the community to review.
        </p>
        <button
          onClick={() => setSuccess(false)}
          className="mt-4 text-sm text-green-700 underline hover:no-underline"
        >
          Add another product
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* Product name */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Product Name <span className="text-red-400">*</span>
        </label>
        <input
          {...register("name")}
          placeholder="e.g. Chocolate Chip Cookie Dough"
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm
                     focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
        {errors.name && (
          <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>
        )}
      </div>

      {/* Brand */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Brand <span className="text-red-400">*</span>
        </label>
        <input
          {...register("brand")}
          placeholder="e.g. Ben & Jerry's"
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm
                     focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
        {errors.brand && (
          <p className="text-xs text-red-500 mt-1">{errors.brand.message}</p>
        )}
      </div>

      {/* Retailer URL */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Retailer URL <span className="text-red-400">*</span>
        </label>
        <p className="text-xs text-gray-500 mb-1.5">
          Paste a link from Amazon, Walmart, Target, Costco, or Meijer.
          Tracking parameters will be stripped automatically.
        </p>
        <input
          {...register("retailer_url")}
          placeholder="https://www.walmart.com/ip/..."
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm
                     focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
        {canonicalized && (
          <p className="text-xs text-green-600 mt-1">
            ✓ Detected: <strong>{canonicalized.retailer}</strong> — will be saved as:{" "}
            <span className="font-mono break-all">{canonicalized.canonicalUrl}</span>
          </p>
        )}
        {errors.retailer_url && (
          <p className="text-xs text-red-500 mt-1">{errors.retailer_url.message}</p>
        )}
      </div>

      {/* Manufacturer description (optional) */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Product Description{" "}
          <span className="text-gray-400 font-normal">(optional)</span>
        </label>
        <textarea
          {...register("manufacturer_desc")}
          placeholder="The description from the manufacturer's packaging or website..."
          rows={3}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm
                     focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
        />
        {errors.manufacturer_desc && (
          <p className="text-xs text-red-500 mt-1">
            {errors.manufacturer_desc.message}
          </p>
        )}
      </div>

      {/* Image URL (optional) */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Image URL{" "}
          <span className="text-gray-400 font-normal">(optional)</span>
        </label>
        <input
          {...register("image_url")}
          placeholder="https://..."
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm
                     focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
        {errors.image_url && (
          <p className="text-xs text-red-500 mt-1">{errors.image_url.message}</p>
        )}
      </div>

      {/* Cloudflare Turnstile — only rendered when NEXT_PUBLIC_TURNSTILE_SITE_KEY is set */}
      {TURNSTILE_SITE_KEY && (
        <TurnstileWidget
          siteKey={TURNSTILE_SITE_KEY}
          onToken={handleCaptchaToken}
          onExpire={handleCaptchaExpire}
        />
      )}

      {serverError && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {serverError}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full bg-amber-500 hover:bg-amber-600 disabled:bg-gray-300
                   disabled:cursor-not-allowed text-white font-semibold py-2.5 rounded-lg
                   transition-colors text-sm"
      >
        {isSubmitting ? "Submitting..." : "Add Product"}
      </button>
    </form>
  );
}
