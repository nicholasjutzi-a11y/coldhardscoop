import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/app/auth/actions";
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

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const isSignedIn = !!user?.email;

  return (
    <html lang="en">
      <body className={`${geist.className} min-h-screen flex flex-col`}>
        {/* ── Navigation ─────────────────────────────────────────────────── */}
        <header className="border-b border-blue-100 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
          <nav className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
            <Link
              href="/"
              className="font-bold text-lg text-blue-900 hover:text-blue-700 transition-colors"
            >
              🍦 Cold Hard Scoop
            </Link>
            <div className="flex items-center gap-4 text-sm">
              <Link
                href="/search"
                className="text-gray-600 hover:text-blue-600 transition-colors"
              >
                Browse
              </Link>
              {isSignedIn ? (
                <div className="flex items-center gap-3">
                  <span className="text-gray-500 hidden sm:block truncate max-w-[160px]">
                    {user.email}
                  </span>
                  <form action={signOutAction}>
                    <button
                      type="submit"
                      className="text-gray-500 hover:text-blue-600 transition-colors"
                    >
                      Log out
                    </button>
                  </form>
                </div>
              ) : (
                <Link
                  href="/auth"
                  className="text-gray-600 hover:text-blue-600 transition-colors"
                >
                  Log in
                </Link>
              )}
              <Link
                href="/submit"
                className="bg-blue-700 text-white px-3 py-1.5 rounded-lg hover:bg-blue-800 transition-colors font-medium"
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
        <footer className="border-t border-blue-100 bg-white/60 py-6 text-center text-sm text-gray-500">
          <p>
            Cold Hard Scoop — Community ice cream reviews.{" "}
            <span className="text-coral-500">No gum required.</span>
          </p>
        </footer>
      </body>
    </html>
  );
}
