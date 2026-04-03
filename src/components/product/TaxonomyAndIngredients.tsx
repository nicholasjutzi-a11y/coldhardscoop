import Link from "next/link";
import type { Tag } from "@/types/database";

interface TaxonomyAndIngredientsProps {
  tags: Tag[];
}

// Displays product tags as clickable chips.
// Clicking a tag navigates to /search?tag=<tag-name> to find similar products.
export function TaxonomyAndIngredients({ tags }: TaxonomyAndIngredientsProps) {
  if (tags.length === 0) return null;

  return (
    <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
      <h2 className="text-lg font-bold text-gray-900 mb-3">Tags</h2>
      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <Link
            key={tag.id}
            href={`/search?tag=${encodeURIComponent(tag.name)}`}
            className="px-3 py-1 text-sm rounded-full bg-amber-50 text-amber-800
                       border border-amber-200 hover:bg-amber-100 hover:border-amber-400
                       transition-colors font-medium"
          >
            {tag.name}
          </Link>
        ))}
      </div>
    </section>
  );
}
