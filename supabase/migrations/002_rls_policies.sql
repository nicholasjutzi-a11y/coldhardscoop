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
