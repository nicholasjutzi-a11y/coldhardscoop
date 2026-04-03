// Server-side Supabase client.
// Use in Server Components, Server Actions, and Route Handlers.
// Reads and writes cookies correctly for SSR session handling.
import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";

export async function createClient() {
  const cookieStore = await cookies();

  const setAll: SetAllCookies = (cookiesToSet) => {
    try {
      cookiesToSet.forEach(({ name, value, options }) =>
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        cookieStore.set(name, value, options as any)
      );
    } catch {
      // setAll called from a Server Component — cookies can't be set.
      // This is fine; the middleware will handle refreshing the session.
    }
  };

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll,
      },
    }
  );
}
