import Image from "next/image";
import { ExternalLink } from "lucide-react";
import type { Product, RetailerLink } from "@/types/database";

interface ProductIdentityProps {
  product: Product;
  retailerLinks: RetailerLink[];
}

// The top section of a product page: image, name, brand, and buy links.
export function ProductIdentity({ product, retailerLinks }: ProductIdentityProps) {
  const retailerLabels: Record<string, string> = {
    amazon: "Amazon",
    walmart: "Walmart",
    target: "Target",
    costco: "Costco",
    meijer: "Meijer",
  };

  return (
    <div className="flex flex-col sm:flex-row gap-6">
      {/* Product image */}
      <div className="flex-shrink-0">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            width={200}
            height={200}
            className="rounded-xl object-contain bg-white border border-gray-100 shadow-sm"
          />
        ) : (
          <div className="w-48 h-48 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-5xl">
            🍦
          </div>
        )}
      </div>

      {/* Name, brand, buy links */}
      <div className="flex flex-col gap-3">
        <div>
          <p className="text-sm font-medium text-amber-600 uppercase tracking-wide">
            {product.brand}
          </p>
          <h1 className="text-2xl font-bold text-gray-900 mt-1">{product.name}</h1>
        </div>

        {product.manufacturer_desc && (
          <p className="text-gray-600 text-sm leading-relaxed max-w-prose">
            {product.manufacturer_desc}
          </p>
        )}

        {/* Buy links */}
        {retailerLinks.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-1">
            {retailerLinks.map((link) => (
              <a
                key={link.id}
                href={link.canonical_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium
                           bg-white border border-gray-200 rounded-lg text-gray-700
                           hover:border-amber-400 hover:text-amber-700 transition-colors shadow-sm"
              >
                {retailerLabels[link.retailer_name] ?? link.retailer_name}
                <ExternalLink size={13} />
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
