import type { NutritionFacts } from "@/types/database";

interface NutritionFactsLabelProps {
  facts: NutritionFacts | null;
}

function Row({
  label,
  value,
  unit,
  bold,
  indent,
}: {
  label: string;
  value: number | null | undefined;
  unit: string;
  bold?: boolean;
  indent?: boolean;
}) {
  return (
    <div
      className={`flex justify-between border-b border-gray-300 py-0.5 text-sm ${
        indent ? "pl-4" : ""
      } ${bold ? "font-bold" : ""}`}
    >
      <span>{label}</span>
      <span>
        {value != null ? `${value}${unit}` : "—"}
      </span>
    </div>
  );
}

// Custom FDA-compliant Nutrition Facts label.
// Matches the 2016 FDA format (larger calorie display, Added Sugars row).
export function NutritionFactsLabel({ facts }: NutritionFactsLabelProps) {
  if (!facts) {
    return (
      <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <h2 className="text-lg font-bold text-gray-900 mb-2">Nutrition Facts</h2>
        <p className="text-sm text-gray-400 italic">
          No nutrition information has been added for this product yet.
        </p>
      </section>
    );
  }

  return (
    <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
      <h2 className="text-lg font-bold text-gray-900 mb-4">Nutrition Facts</h2>

      {/* FDA-style panel */}
      <div className="border-2 border-black max-w-xs font-sans text-black bg-white p-2">
        <p className="text-3xl font-black leading-none border-b-8 border-black pb-1">
          Nutrition Facts
        </p>

        {/* Calories — extra large as per FDA 2016 rules */}
        <div className="border-b-4 border-black py-1">
          <div className="flex items-end justify-between">
            <span className="text-sm font-bold">Calories</span>
            <span className="text-5xl font-black leading-none">
              {facts.calories != null ? Math.round(facts.calories) : "—"}
            </span>
          </div>
        </div>

        {/* Nutrients */}
        <div className="text-xs mt-1">
          <p className="text-right font-bold border-b border-gray-300 pb-0.5 mb-0.5">
            % Daily Value*
          </p>
          <Row label="Total Fat"    value={facts.total_fat}    unit="g" bold />
          <Row label="Trans Fat"    value={facts.trans_fat}    unit="g" indent />
          <Row label="Added Sugars" value={facts.added_sugars} unit="g" indent />
        </div>

        <p className="text-xs mt-2 text-gray-600 leading-tight">
          *Percent Daily Values are based on a 2,000 calorie diet.
        </p>
      </div>

      {/* Ingredients */}
      {facts.ingredients && (
        <div className="mt-4">
          <p className="text-sm font-bold text-gray-800">Ingredients</p>
          <p className="text-xs text-gray-600 mt-1 leading-relaxed">{facts.ingredients}</p>
        </div>
      )}
    </section>
  );
}
