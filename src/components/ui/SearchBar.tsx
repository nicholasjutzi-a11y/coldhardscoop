"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface SearchBarProps {
  initialQuery?: string;
  placeholder?: string;
}

// Full-text search bar. On submit, navigates to /search?q=<query>.
export function SearchBar({
  initialQuery = "",
  placeholder = "Search ice cream products...",
}: SearchBarProps) {
  const [query, setQuery] = useState(initialQuery);
  const router = useRouter();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="relative flex items-center">
        <Search
          className="absolute left-3 text-gray-400 pointer-events-none"
          size={20}
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-10 pr-4 py-3 rounded-xl border border-amber-200 bg-white
                     focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent
                     text-gray-800 placeholder-gray-400 text-base shadow-sm"
        />
        <button
          type="submit"
          className="absolute right-2 bg-amber-500 hover:bg-amber-600 text-white
                     px-4 py-1.5 rounded-lg text-sm font-medium transition-colors"
        >
          Search
        </button>
      </div>
    </form>
  );
}
