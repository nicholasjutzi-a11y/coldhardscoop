// Session refresh helper used by src/middleware.ts.
// Refreshes the Supabase session token on every request so it doesn't expire.
// Also handles the anonymous sign-in for first-time visitors.
import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const setAll: SetAllCookies = (cookiesToSet) => {
    cookiesToSet.forEach(({ name, value }) =>
      request.cookies.set(name, value)
    );
    supabaseResponse = NextResponse.next({ request });
    cookiesToSet.forEach(({ name, value, options }) =>
      // Next.js cookie options are compatible but have a slightly different type signature
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      supabaseResponse.cookies.set(name, value, options as any)
    );
  };

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll,
      },
    }
  );

  // Refresh the session — this also resolves the current user.
  const { data: { user } } = await supabase.auth.getUser();

  // If no session exists, silently sign in as anonymous.
  // This gives every visitor an identity without requiring sign-up.
  if (!user) {
    await supabase.auth.signInAnonymously();
  }

  return supabaseResponse;
}
