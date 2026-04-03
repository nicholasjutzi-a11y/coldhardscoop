import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://coldhardscoop.com"),
  title: {
    default: "Cold Hard Scoop — Ice Cream Reviews",
    template: "%s — Cold Hard Scoop",
  },
  description:
    "Honest ice cream reviews from real people. Find ratings from anonymous tasters, registered members, and verified professionals.",
  openGraph: {
    type: "website",
    siteName: "Cold Hard Scoop",
    title: "Cold Hard Scoop — Ice Cream Reviews",
    description:
      "Honest ice cream reviews from real people. Find out what's actually worth buying.",
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: "Cold Hard Scoop — Ice Cream Reviews",
    description:
      "Honest ice cream reviews from real people. Find out what's actually worth buying.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${geist.className} min-h-screen flex flex-col`}>
        {/* ── Navigation ─────────────────────────────────────────────────── */}
        <header className="border-b border-amber-100 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
          <nav className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
            <Link
              href="/"
              className="font-bold text-lg text-amber-800 hover:text-amber-600 transition-colors"
            >
              🍦 Cold Hard Scoop
            </Link>
            <div className="flex gap-4 text-sm">
              <Link
                href="/search"
                className="text-gray-600 hover:text-amber-700 transition-colors"
              >
                Browse
              </Link>
              <Link
                href="/submit"
                className="bg-amber-600 text-white px-3 py-1.5 rounded-lg hover:bg-amber-700 transition-colors font-medium"
              >
                + Add Product
              </Link>
            </div>
          </nav>
        </header>

        {/* ── Page Content ────────────────────────────────────────────────── */}
        <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-8">
          {children}
        </main>

        {/* ── Footer ──────────────────────────────────────────────────────── */}
        <footer className="border-t border-amber-100 bg-white/60 py-6 text-center text-sm text-gray-500">
          <p>
            Cold Hard Scoop — Community ice cream reviews.{" "}
            <span className="text-amber-600">No gum required.</span>
          </p>
        </footer>
      </body>
    </html>
  );
}
