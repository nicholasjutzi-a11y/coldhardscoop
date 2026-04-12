// ============================================================
// Edge Function: submit-review
// The only way to write a review to the database.
// Handles rate limiting (3 per hour per IP), validates input,
// looks up the user's tier, and inserts the review.
//
// Runs on Deno (NOT Node.js). Use Deno-compatible imports only.
// ============================================================

import { createClient } from "npm:@supabase/supabase-js@2";
import { Ratelimit } from "npm:@upstash/ratelimit@2";
import { Redis } from "npm:@upstash/redis@1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  // Handle CORS preflight (browser sends this before the real request)
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // ── Step 1: Extract client IP ────────────────────────────────────────────
    // x-forwarded-for can contain multiple IPs (proxies). Take the first one.
    const forwarded = req.headers.get("x-forwarded-for") ?? "127.0.0.1";
    const clientIp = forwarded.split(",")[0].trim();

    // ── Step 2: Rate limiting via Upstash Redis ──────────────────────────────
    // Sliding window: 3 reviews per hour per IP address.
    // Uses HTTP REST (not TCP) because Deno/serverless can't hold TCP connections.
    const redis = new Redis({
      url: Deno.env.get("UPSTASH_REDIS_REST_URL")!,
      token: Deno.env.get("UPSTASH_REDIS_REST_TOKEN")!,
    });

    const ratelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(3, "1 h"),
      prefix: "coldhardscoop:submit-review",
    });

    const { success, limit, remaining, reset } = await ratelimit.limit(clientIp);

    if (!success) {
      return new Response(
        JSON.stringify({
          error: "Too many reviews. You can submit 3 reviews per hour.",
          limit,
          remaining: 0,
          reset_at: new Date(reset).toISOString(),
        }),
        {
          status: 429,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
            "X-RateLimit-Limit": String(limit),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": String(reset),
          },
        }
      );
    }

    // ── Step 2b: Per-submission cooldown (30 seconds between reviews) ────────
    // Prevents burst spam — a user can't fire off 3 reviews in rapid succession
    // even if they haven't hit the hourly cap yet.
    const cooldownKey = `coldhardscoop:review-cooldown:${clientIp}`;
    const cooldownTtl = await redis.ttl(cooldownKey);
    if (cooldownTtl > 0) {
      return new Response(
        JSON.stringify({
          error: "cooldown",
          retry_after: cooldownTtl,
        }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Step 3: Validate the Authorization header ────────────────────────────
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Missing or invalid Authorization header." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const userJwt = authHeader.replace("Bearer ", "");

    // ── Step 4: Validate the request body ────────────────────────────────────
    let body: { product_id?: unknown; rating?: unknown; content?: unknown };
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: "Request body must be valid JSON." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { product_id, rating, content } = body;

    // Validate product_id is a UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (typeof product_id !== "string" || !uuidRegex.test(product_id)) {
      return new Response(
        JSON.stringify({ error: "product_id must be a valid UUID." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate rating is an integer 1–5
    if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return new Response(
        JSON.stringify({ error: "rating must be an integer between 1 and 5." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate content length (optional field)
    if (content !== undefined && content !== null) {
      if (typeof content !== "string" || content.length > 2000) {
        return new Response(
          JSON.stringify({ error: "content must be a string of 2000 characters or fewer." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // ── Step 5: Look up user's tier using their JWT ──────────────────────────
    // Create a Supabase client scoped to this user (uses their JWT, not service role).
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${userJwt}` } },
    });

    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired session. Please refresh and try again." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: profile, error: profileError } = await userClient
      .from("profiles")
      .select("user_tier")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return new Response(
        JSON.stringify({ error: "User profile not found." }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const tierAtTime = profile.user_tier;

    // ── Step 5b: Enforce written-review restriction ──────────────────────────
    // Anonymous users may submit a star rating but not written content.
    // Members and professionals may submit both.
    if (content && typeof content === "string" && content.trim().length > 0 && tierAtTime === "anonymous") {
      return new Response(
        JSON.stringify({ error: "Create a free account to leave a written review." }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Step 6: Insert the review using the service role key ─────────────────
    // The service role key bypasses RLS. This is the ONLY place in the codebase
    // that is allowed to use it. It must never appear in any src/ file.
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: newReview, error: insertError } = await adminClient
      .from("reviews")
      .insert({
        user_id: user.id,
        product_id,
        rating,
        content: content ?? null,
        tier_at_time: tierAtTime,
      })
      .select()
      .single();

    if (insertError) {
      console.error("Review insert error:", insertError);
      return new Response(
        JSON.stringify({ error: "Failed to save review. Please try again." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Step 7: Start the 30-second cooldown for this IP ────────────────────
    await redis.set(cooldownKey, "1", { ex: 30 });

    // ── Step 8: Return the created review ────────────────────────────────────
    return new Response(
      JSON.stringify({
        data: newReview,
        rateLimit: { remaining, limit },
      }),
      {
        status: 201,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
          "X-RateLimit-Remaining": String(remaining),
        },
      }
    );

  } catch (err) {
    console.error("Unexpected error in submit-review:", err);
    return new Response(
      JSON.stringify({ error: "An unexpected error occurred." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
