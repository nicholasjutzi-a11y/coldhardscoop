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
