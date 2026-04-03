import { ProductSubmitForm } from "@/components/forms/ProductSubmitForm";

export const metadata = {
  title: "Add a Product — Cold Hard Scoop",
};

export default function SubmitPage() {
  return (
    <div className="max-w-lg mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Add an Ice Cream Product</h1>
        <p className="text-sm text-gray-500 mt-1">
          Help grow the catalog. Paste a link from a supported retailer and we&apos;ll
          clean it up automatically.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <ProductSubmitForm />
      </div>

      <div className="mt-4 text-xs text-gray-400 text-center">
        Supported retailers: Amazon, Walmart, Target, Costco, Meijer
      </div>
    </div>
  );
}
