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
