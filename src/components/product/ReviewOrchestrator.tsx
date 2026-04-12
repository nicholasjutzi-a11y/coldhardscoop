"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { StarRating } from "@/components/ui/StarRating";
import { ReviewForm } from "@/components/forms/ReviewForm";
import type { Review, UserTier } from "@/types/database";

interface ReviewOrchestratorProps {
  productId: string;
  userTier: UserTier;
}

const TIER_LABELS: Record<UserTier, string> = {
  anonymous: "Anonymous",
  member: "Member",
  professional: "Professional ✓",
};

const TIER_BADGE_CLASSES: Record<UserTier, string> = {
  anonymous: "bg-gray-100 text-gray-600",
  member:    "bg-blue-50 text-blue-700",
  professional: "bg-coral-50 text-coral-700",
};

// Shows the review list for a product and the form to add a new review.
// Runs on the client so the list updates immediately after submission.
export function ReviewOrchestrator({ productId, userTier }: ReviewOrchestratorProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("reviews")
      .select("*")
      .eq("product_id", productId)
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data }) => {
        setReviews(data ?? []);
        setLoading(false);
      });
  }, [productId]);

  function handleNewReview(review: Review) {
    setReviews((prev) => [review, ...prev]);
  }

  return (
    <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
      <h2 className="text-lg font-bold text-gray-900 mb-4">
        Reviews {reviews.length > 0 && `(${reviews.length})`}
      </h2>

      {/* Submit form */}
      <div className="mb-6 pb-6 border-b border-gray-100">
        <ReviewForm productId={productId} userTier={userTier} onSuccess={handleNewReview} />
      </div>

      {/* Review list */}
      {loading ? (
        <p className="text-sm text-gray-400">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-gray-400 italic">
          No reviews yet. Be the first to leave one!
        </p>
      ) : (
        <ul className="space-y-4">
          {reviews.map((review) => (
            <li key={review.id} className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <StarRating rating={review.rating} size={14} />
                <span className="text-sm font-semibold text-gray-800">
                  {review.rating}/5
                </span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    TIER_BADGE_CLASSES[review.tier_at_time]
                  }`}
                >
                  {TIER_LABELS[review.tier_at_time]}
                </span>
                <time className="text-xs text-gray-400 ml-auto">
                  {new Date(review.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </time>
              </div>
              {review.content && (
                <p className="text-sm text-gray-700 leading-relaxed pl-0.5">
                  {review.content}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
