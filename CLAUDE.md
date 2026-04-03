# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Cold Hard Scoop** — an ice cream product review and rating website. Users can browse products, read reviews, and submit their own ratings. The core differentiator is a **three-tier rating system**: anonymous visitors, registered members, and (future) verified professional reviewers each contribute to separate score aggregates shown on product pages.

The full architectural blueprint is in `Next.js Ice Cream Review App Guide.pdf`. Read it before implementing any feature. It contains schema definitions, RLS policies, Edge Function logic, and common AI pitfalls to avoid.

---

## Technology Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript
- **Database:** Supabase (PostgreSQL + Auth + Row-Level Security)
- **Serverless:** Supabase Edge Functions (Deno runtime)
- **Rate limiting:** Upstash Redis (HTTP-based, serverless-compatible)
- **Hosting:** Vercel (frontend), Supabase (database), Upstash (Redis)
- **Forms:** react-hook-form + zod
- **Icons:** lucide-react

## Commands

Once the project is initialized, standard commands will be:

```bash
# Development
npm run dev          # Start Next.js dev server (localhost:3000)
npm run build        # Production build
npm run lint         # ESLint

# Supabase local development
supabase start       # Start local Supabase stack (requires Docker)
supabase db reset    # Re-run all migrations from scratch
supabase functions serve submit-review  # Serve Edge Function locally

# Deploy
supabase db push     # Push migrations to remote Supabase project
supabase functions deploy submit-review
```

## Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL           # Public — safe for client bundle
NEXT_PUBLIC_SUPABASE_ANON_KEY      # Public — safe for client bundle
SUPABASE_SERVICE_ROLE_KEY          # Secret — Edge Function only, never client
UPSTASH_REDIS_REST_URL             # Secret — Edge Function only
UPSTASH_REDIS_REST_TOKEN           # Secret — Edge Function only
```

---

## Architecture

### Data Flow

```
Browser → Next.js (Vercel)
           ├─ Read path: RSC fetches directly from Supabase via server client
           └─ Write path (reviews): POST to Edge Function
                  → Upstash Redis (rate limit: 3 reviews/hour/IP, sliding window)
                  → Supabase service-role INSERT into reviews table
```

Product submission (not reviews) goes through a Next.js Server Action, not the Edge Function.

### Database Schema (key tables)

| Table | Purpose |
|---|---|
| `products` | Core product record; includes `search_vector tsvector` with GIN index |
| `nutrition_facts` | 1:1 with products |
| `tags` | Discrete attributes (vegan, gluten-free, chocolate, etc.) |
| `product_tags` | Many:many junction |
| `retailer_links` | Canonical buy-links for Amazon, Walmart, Target, Costco, Meijer |
| `profiles` | Extends `auth.users`; stores `tier` (anonymous/member/professional) |
| `reviews` | Stores `rating`, `content`, and `tier_at_time` (tier snapshotted at submission) |
| `product_tiered_scores` | **VIEW** — aggregated AVG + count per tier via `CASE WHEN` |

### Authentication Flow

- On first visit, Next.js middleware auto-signs in the user anonymously via Supabase Auth
- Anonymous users get a real `auth.users` row so reviews are always tied to an identity
- Users can "upgrade" to a named account (email/password) which preserves review history
- Stale anonymous accounts (30+ days old, zero reviews) are cleaned up via `pg_cron`

### Search

Full-text search via PostgreSQL `tsvector` with GIN index — no external search service. Queries hit the `search_vector` column on `products`.

### URL Canonicalization

Retailer links are normalized via regex before insertion to prevent duplicate products. Use the specific non-greedy patterns from the blueprint PDF — do **not** use greedy `.*` patterns.

---

## Critical Rules (from the blueprint)

1. **Never expose `SUPABASE_SERVICE_ROLE_KEY` to the client bundle.** It belongs only in the Edge Function environment.
2. **Never INSERT/UPDATE the `product_tiered_scores` view.** It is read-only.
3. **All review submissions must route through the Edge Function**, not direct client-to-database writes — this is how rate limiting is enforced.
4. **Edge Functions run Deno, not Node.js.** Use `npm:` specifiers or `esm.sh` for packages; do not use bare Node.js imports.
5. **Next.js 15 does not cache by default.** Do not assume RSC responses are cached; be explicit with `cache` options when needed.
6. **Use `supabase/config.toml`** with `verify_jwt = false` for the `submit-review` function during local development (anonymous users have valid JWTs but the local emulator may reject them otherwise).

## Implementation Phases

The blueprint defines a 6-phase execution plan with human review checkpoints between phases:

1. Database schema migrations (SQL)
2. RLS policies + views + `pg_cron` cleanup job
3. Edge Function (`submit-review`) + Upstash Redis integration
4. Next.js project setup + anonymous auth middleware
5. Read-path UI (product pages, search, tiered score display)
6. Write-path UI (product submission form, review form, URL validation)

Complete and verify each phase before starting the next.
