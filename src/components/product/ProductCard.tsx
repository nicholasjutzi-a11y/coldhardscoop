import Link from "next/link";
import Image from "next/image";
import { StarRating } from "@/components/ui/StarRating";
import type { Product, TieredScores } from "@/types/database";

interface ProductCardProps {
  product: Product;
  scores?: TieredScores | null;
}

interface TierRowProps {
  label: string;
  avg: number | null;
  count: number;
}

function TierRow({ label, avg, count }: TierRowProps) {
  if (avg === null) return null;
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-gray-500 shrink-0">{label}</span>
      <div className="flex items-center gap-1.5">
        <StarRating rating={avg} size={11} />
        <span className="font-semibold text-gray-700 tabular-nums">
          {avg.toFixed(1)}
        </span>
        <span className="text-gray-400">({count})</span>
      </div>
    </div>
  );
}

export function ProductCard({ product, scores }: ProductCardProps) {
  const anonCount  = Number(scores?.anonymous_count ?? 0);
  const memberCount = Number(scores?.member_count ?? 0);
  const proCount   = Number(scores?.professional_count ?? 0);
  const totalReviews = anonCount + memberCount + proCount;

  // Weighted overall average across all tiers
  const overallAvg = totalReviews > 0
    ? (
        (scores?.anonymous_avg     ?? 0) * anonCount +
        (scores?.member_avg        ?? 0) * memberCount +
        (scores?.professional_avg  ?? 0) * proCount
      ) / totalReviews
    : null;

  const hasAnyTierScore =
    scores?.anonymous_avg !== null ||
    scores?.member_avg !== null ||
    scores?.professional_avg !== null;

  return (
    <Link
      href={`/product/${product.id}`}
      className="group bg-white rounded-xl border border-gray-100 shadow-sm
                 hover:shadow-md hover:border-blue-200 transition-all p-4 flex flex-col gap-3"
    >
      {/* Image + hover overlay */}
      <div className="relative aspect-square bg-blue-50 rounded-lg overflow-hidden flex items-center justify-center">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            width={160}
            height={160}
            className="object-contain group-hover:scale-105 transition-transform duration-200"
          />
        ) : (
          <span className="text-5xl">🍦</span>
        )}

        {/* Tier breakdown — slides up on hover */}
        {hasAnyTierScore && (
          <div
            className="absolute inset-x-0 bottom-0 bg-white/97 backdrop-blur-sm
                       translate-y-full group-hover:translate-y-0
                       transition-transform duration-200 ease-out
                       px-3 py-2.5 space-y-1 text-xs border-t border-gray-100"
          >
            <TierRow
              label="Anonymous"
              avg={scores?.anonymous_avg ?? null}
              count={anonCount}
            />
            <TierRow
              label="Member"
              avg={scores?.member_avg ?? null}
              count={memberCount}
            />
            <TierRow
              label="Pro"
              avg={scores?.professional_avg ?? null}
              count={proCount}
            />
          </div>
        )}
      </div>

      {/* Brand + name + overall score */}
      <div>
        <p className="text-xs font-medium text-blue-700 uppercase tracking-wide">
          {product.brand}
        </p>
        <p className="text-sm font-semibold text-gray-800 mt-0.5 leading-snug line-clamp-2">
          {product.name}
        </p>
        {overallAvg !== null ? (
          <div className="flex items-center gap-1.5 mt-1.5">
            <StarRating rating={overallAvg} size={13} />
            <span className="text-xs text-gray-500 tabular-nums">
              {overallAvg.toFixed(1)} · {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
            </span>
          </div>
        ) : (
          <p className="text-xs text-gray-400 mt-1.5 italic">No reviews yet</p>
        )}
      </div>
    </Link>
  );
}
