import Link from "next/link";
import Image from "next/image";
import { StarRating } from "@/components/ui/StarRating";
import type { Product } from "@/types/database";

interface ProductCardProps {
  product: Product;
  avgRating?: number | null;
  reviewCount?: number;
}

export function ProductCard({ product, avgRating = null, reviewCount = 0 }: ProductCardProps) {
  return (
    <Link
      href={`/product/${product.id}`}
      className="group bg-white rounded-xl border border-gray-100 shadow-sm
                 hover:shadow-md hover:border-blue-200 transition-all p-4 flex flex-col gap-3"
    >
      {/* Image */}
      <div className="aspect-square bg-blue-50 rounded-lg flex items-center justify-center overflow-hidden">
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

      {/* Name + Brand */}
      <div>
        <p className="text-xs font-medium text-blue-700 uppercase tracking-wide">
          {product.brand}
        </p>
        <p className="text-sm font-semibold text-gray-800 mt-0.5 leading-snug line-clamp-2">
          {product.name}
        </p>
      </div>

      {/* Rating + review count */}
      <div className="mt-auto pt-2 border-t border-gray-50">
        {reviewCount > 0 && avgRating !== null ? (
          <div className="flex items-center gap-1.5">
            <StarRating rating={avgRating} size={12} />
            <span className="text-xs text-gray-500">
              {reviewCount} {reviewCount === 1 ? "review" : "reviews"}
            </span>
          </div>
        ) : (
          <span className="text-xs text-gray-400">No reviews yet</span>
        )}
      </div>
    </Link>
  );
}
