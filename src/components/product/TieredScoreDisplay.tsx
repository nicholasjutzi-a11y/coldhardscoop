import { StarRating } from "@/components/ui/StarRating";
import type { TieredScores } from "@/types/database";

interface TieredScoreDisplayProps {
  scores: TieredScores | null;
}

interface TierRowProps {
  label: string;
  description: string;
  avg: number | null;
  count: number;
}

function TierRow({ label, description, avg, count }: TierRowProps) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
      <div>
        <p className="font-semibold text-gray-800">{label}</p>
        <p className="text-xs text-gray-500">{description}</p>
      </div>
      <div className="flex items-center gap-3">
        {avg !== null ? (
          <>
            <StarRating rating={avg} size={18} />
            <span className="text-lg font-bold text-amber-600 tabular-nums w-10 text-right">
              {avg.toFixed(1)}
            </span>
            <span className="text-xs text-gray-400 w-20 text-right">
              {count.toLocaleString()} {count === 1 ? "review" : "reviews"}
            </span>
          </>
        ) : (
          <span className="text-sm text-gray-400 italic">No reviews yet</span>
        )}
      </div>
    </div>
  );
}

// Displays the three-tier rating breakdown for a product.
// Reads from the product_tiered_scores PostgreSQL view.
export function TieredScoreDisplay({ scores }: TieredScoreDisplayProps) {
  return (
    <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
      <h2 className="text-lg font-bold text-gray-900 mb-1">Community Ratings</h2>
      <p className="text-xs text-gray-500 mb-4">
        Scores are kept separate by reviewer type so you can weigh them accordingly.
      </p>

      <div>
        <TierRow
          label="Anonymous"
          description="Anyone who visits — no account required"
          avg={scores?.anonymous_avg ?? null}
          count={Number(scores?.anonymous_count ?? 0)}
        />
        <TierRow
          label="Member"
          description="Free registered accounts"
          avg={scores?.member_avg ?? null}
          count={Number(scores?.member_count ?? 0)}
        />
        <TierRow
          label="Professional"
          description="Verified expert reviewers"
          avg={scores?.professional_avg ?? null}
          count={Number(scores?.professional_count ?? 0)}
        />
      </div>
    </section>
  );
}
