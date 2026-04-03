-- ============================================================
-- COLD HARD SCOOP — All Database Migrations (1, 2, 3)
-- ============================================================
-- HOW TO USE:
--   1. Go to your Supabase project → SQL Editor
--   2. Paste this entire file and click "Run"
--   3. After it succeeds, go to Database → Extensions → enable "pg_cron"
--   4. Then paste the contents of supabase/migrations/004_pg_cron.sql separately
-- ============================================================

-- ============================================================
-- Migration 001: Initial Schema
-- Creates all 7 tables for Cold Hard Scoop.
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── User tier enum ────────────────────────────────────────────────────────────
-- Defines the three levels of reviewer credibility.
-- anonymous: auto-assigned to all visitors
-- member:    users who created a free account
-- professional: verified expert reviewers (Phase 2)
CREATE TYPE user_tier_enum AS ENUM ('anonymous', 'member', 'professional');

-- ── profiles ─────────────────────────────────────────────────────────────────
-- One row per user. Links to Supabase's built-in auth.users table.
-- Created automatically via trigger when a user first visits (see migration 003).
CREATE TABLE profiles (
  id        UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  user_tier user_tier_enum NOT NULL DEFAULT 'anonymous',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── products ──────────────────────────────────────────────────────────────────
-- Core product catalog. The search_vector column is automatically kept up to
-- date by PostgreSQL — it powers the full-text search feature.
CREATE TABLE products (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name              TEXT NOT NULL,
  brand             TEXT NOT NULL,
  image_url         TEXT,
  manufacturer_desc TEXT,
  search_vector     TSVECTOR GENERATED ALWAYS AS (
    to_tsvector(
      'english',
      coalesce(name, '') || ' ' ||
      coalesce(brand, '') || ' ' ||
      coalesce(manufacturer_desc, '')
    )
  ) STORED,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- GIN index makes full-text search fast even with thousands of products.
CREATE INDEX products_search_idx ON products USING GIN (search_vector);

-- ── nutrition_facts ───────────────────────────────────────────────────────────
-- One row per product. Stores the numbers that appear on the FDA nutrition label.
CREATE TABLE nutrition_facts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id    UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  calories      NUMERIC(6, 1),
  total_fat     NUMERIC(6, 2),   -- grams
  trans_fat     NUMERIC(6, 2),   -- grams
  added_sugars  NUMERIC(6, 2),   -- grams
  ingredients   TEXT,
  UNIQUE (product_id)             -- enforces the one-to-one relationship
);

-- ── tags ──────────────────────────────────────────────────────────────────────
-- A lookup table of product attributes.
-- Examples: 'vegan', 'gluten-free', 'chocolate', 'vanilla', 'low-fat'
CREATE TABLE tags (
  id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE
);

-- ── product_tags ──────────────────────────────────────────────────────────────
-- Connects products to their tags (many products can have many tags).
CREATE TABLE product_tags (
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  tag_id     UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, tag_id)
);

-- ── retailer_links ────────────────────────────────────────────────────────────
-- Stores canonical (cleaned-up) buy links for each supported retailer.
-- URLs are validated and canonicalized before insertion (see url-validators.ts).
CREATE TABLE retailer_links (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id     UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  retailer_name  TEXT NOT NULL,   -- e.g. 'amazon', 'walmart', 'target'
  canonical_url  TEXT NOT NULL,
  UNIQUE (product_id, retailer_name)
);

-- ── reviews ───────────────────────────────────────────────────────────────────
-- Every review submitted. Note: there is NO insert RLS policy here.
-- All writes must come through the Edge Function (submit-review) which
-- uses the service role key to bypass RLS. This enforces rate limiting.
CREATE TABLE reviews (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES profiles(id) ON DELETE SET NULL,
  product_id   UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  rating       SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  content      TEXT CHECK (char_length(content) <= 2000),
  tier_at_time user_tier_enum NOT NULL,  -- snapshot of user's tier at submission time
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for fast lookups of all reviews for a product
CREATE INDEX reviews_product_idx ON reviews (product_id);
-- ============================================================
-- Migration 002: Row-Level Security Policies
-- Controls who can read and write to each table.
-- ============================================================

-- Enable RLS on all tables (nothing is accessible until policies are added)
ALTER TABLE profiles       ENABLE ROW LEVEL SECURITY;
ALTER TABLE products       ENABLE ROW LEVEL SECURITY;
ALTER TABLE nutrition_facts ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags           ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_tags   ENABLE ROW LEVEL SECURITY;
ALTER TABLE retailer_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews        ENABLE ROW LEVEL SECURITY;

-- ── profiles ─────────────────────────────────────────────────────────────────
-- Anyone can read any profile (tier info is public).
-- Users can only update their own profile (e.g. to upgrade from anonymous to member).
-- Profiles are created automatically by the trigger in migration 003, not by users.
CREATE POLICY "profiles: public read"
  ON profiles FOR SELECT USING (true);

CREATE POLICY "profiles: users update own"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- ── products ──────────────────────────────────────────────────────────────────
-- Anyone can browse products.
-- Any logged-in user (including anonymous) can add products.
CREATE POLICY "products: public read"
  ON products FOR SELECT USING (true);

CREATE POLICY "products: authenticated insert"
  ON products FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- ── nutrition_facts ───────────────────────────────────────────────────────────
CREATE POLICY "nutrition_facts: public read"
  ON nutrition_facts FOR SELECT USING (true);

CREATE POLICY "nutrition_facts: authenticated insert"
  ON nutrition_facts FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- ── tags ──────────────────────────────────────────────────────────────────────
-- Tags are read-only for regular users. Only added by admins via migrations.
CREATE POLICY "tags: public read"
  ON tags FOR SELECT USING (true);

-- ── product_tags ──────────────────────────────────────────────────────────────
CREATE POLICY "product_tags: public read"
  ON product_tags FOR SELECT USING (true);

CREATE POLICY "product_tags: authenticated insert"
  ON product_tags FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- ── retailer_links ────────────────────────────────────────────────────────────
CREATE POLICY "retailer_links: public read"
  ON retailer_links FOR SELECT USING (true);

CREATE POLICY "retailer_links: authenticated insert"
  ON retailer_links FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- ── reviews ───────────────────────────────────────────────────────────────────
-- Anyone can read reviews.
-- ⚠️  There is NO insert policy here — intentionally.
-- All review writes must come through the submit-review Edge Function,
-- which uses the service role key (bypasses RLS entirely). This is how
-- rate limiting is enforced — there is no other way to write a review.
CREATE POLICY "reviews: public read"
  ON reviews FOR SELECT USING (true);
-- ============================================================
-- Migration 003: Views and Triggers
-- 1. product_tiered_scores view — auto-calculates ratings per tier
-- 2. handle_new_user trigger — auto-creates a profile on sign-up
-- ============================================================

-- ── product_tiered_scores VIEW ────────────────────────────────────────────────
-- This view calculates the average rating and review count separately for
-- each reviewer tier. It reads from the reviews table and recalculates
-- automatically whenever reviews are added.
--
-- ⚠️  DO NOT try to INSERT or UPDATE this view — it is read-only.
--    All data comes from the reviews table.
CREATE VIEW product_tiered_scores AS
SELECT
  product_id,

  -- Anonymous tier
  ROUND(AVG(CASE WHEN tier_at_time = 'anonymous' THEN rating END)::NUMERIC, 2)
    AS anonymous_avg,
  COUNT(CASE WHEN tier_at_time = 'anonymous' THEN 1 END)
    AS anonymous_count,

  -- Member tier
  ROUND(AVG(CASE WHEN tier_at_time = 'member' THEN rating END)::NUMERIC, 2)
    AS member_avg,
  COUNT(CASE WHEN tier_at_time = 'member' THEN 1 END)
    AS member_count,

  -- Professional tier
  ROUND(AVG(CASE WHEN tier_at_time = 'professional' THEN rating END)::NUMERIC, 2)
    AS professional_avg,
  COUNT(CASE WHEN tier_at_time = 'professional' THEN 1 END)
    AS professional_count

FROM reviews
GROUP BY product_id;

-- ── handle_new_user trigger ───────────────────────────────────────────────────
-- Every time Supabase creates a new user in auth.users (whether anonymous
-- or via email sign-up), this trigger immediately creates a matching row in
-- the profiles table. This keeps the two tables in sync automatically.
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER  -- runs with the privileges of the function owner, not the caller
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, user_tier)
  VALUES (NEW.id, 'anonymous');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();
