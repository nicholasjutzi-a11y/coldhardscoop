"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Star } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Review, UserTier } from "@/types/database";

const schema = z.object({
  rating: z.number().int().min(1, "Please select a rating").max(5),
  content: z.string().max(2000, "Review must be 2000 characters or fewer").optional(),
});

type FormValues = z.infer<typeof schema>;

interface ReviewFormProps {
  productId: string;
  userTier: UserTier;
  onSuccess: (review: Review) => void;
}

// Star selector + optional text box. Submits directly to the Edge Function.
export function ReviewForm({ productId, userTier, onSuccess }: ReviewFormProps) {
  const canWriteReview = userTier !== "anonymous";
  const [hoveredStar, setHoveredStar] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rateLimited, setRateLimited] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { rating: 0 },
  });

  const selectedRating = watch("rating");

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    setError(null);
    setRateLimited(false);

    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      setError("Your session has expired. Please refresh the page.");
      setSubmitting(false);
      return;
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const res = await fetch(`${supabaseUrl}/functions/v1/submit-review`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        product_id: productId,
        rating: values.rating,
        content: values.content || undefined,
      }),
    });

    const json = await res.json();

    if (res.status === 429) {
      setRateLimited(true);
      setSubmitting(false);
      return;
    }

    if (!res.ok) {
      setError(json.error ?? "Something went wrong. Please try again.");
      setSubmitting(false);
      return;
    }

    onSuccess(json.data as Review);
    reset({ rating: 0, content: "" });
    setSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <p className="text-sm font-semibold text-gray-700">Leave a Review</p>

      {/* Star selector */}
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => setValue("rating", star, { shouldValidate: true })}
            onMouseEnter={() => setHoveredStar(star)}
            onMouseLeave={() => setHoveredStar(0)}
            className="focus:outline-none"
            aria-label={`Rate ${star} star${star !== 1 ? "s" : ""}`}
          >
            <Star
              size={28}
              className={`transition-colors ${
                star <= (hoveredStar || selectedRating)
                  ? "text-amber-400 fill-amber-400"
                  : "text-gray-300 fill-gray-300"
              }`}
            />
          </button>
        ))}
        {selectedRating > 0 && (
          <span className="text-sm text-gray-500 ml-2">
            {["", "Poor", "Fair", "Good", "Great", "Excellent"][selectedRating]}
          </span>
        )}
      </div>
      {errors.rating && (
        <p className="text-xs text-red-500">{errors.rating.message}</p>
      )}

      {/* Written review — members and pros only */}
      {canWriteReview ? (
        <>
          <textarea
            {...register("content")}
            placeholder="Share your thoughts (optional)..."
            rows={3}
            className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2
                       focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none
                       placeholder-gray-400 text-gray-800"
          />
          {errors.content && (
            <p className="text-xs text-red-500">{errors.content.message}</p>
          )}
        </>
      ) : (
        <p className="text-xs text-gray-400">
          <a href="/auth" className="text-blue-600 hover:underline">Create a free account</a>
          {" "}to leave a written review.
        </p>
      )}

      {/* Feedback messages */}
      {rateLimited && (
        <p className="text-sm text-orange-600 bg-orange-50 border border-orange-200 rounded-lg px-3 py-2">
          You&apos;ve submitted 3 reviews this hour. Please wait before submitting again.
        </p>
      )}
      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting || selectedRating === 0}
        className="bg-blue-700 hover:bg-blue-800 disabled:bg-gray-300 disabled:cursor-not-allowed
                   text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
      >
        {submitting ? "Submitting..." : "Submit Review"}
      </button>
    </form>
  );
}
