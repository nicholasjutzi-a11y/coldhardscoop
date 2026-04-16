-- ============================================================
-- Migration 005: Add view_count to products
-- Tracks how many times each product page has been viewed.
-- ============================================================

-- Add the column. Defaults to 0 so all existing products start at zero.
ALTER TABLE products ADD COLUMN view_count INTEGER NOT NULL DEFAULT 0;

-- There is no broad UPDATE policy on the products table (by design).
-- A SECURITY DEFINER function gives any authenticated visitor a safe,
-- narrow write path — it can only increment, not overwrite other fields.
CREATE OR REPLACE FUNCTION increment_view_count(p_product_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE products SET view_count = view_count + 1 WHERE id = p_product_id;
END;
$$;

-- Grant execute to both roles used by visitors.
-- 'authenticated' covers anonymous and named users (middleware signs everyone in).
-- 'anon' covers any request that arrives before the session cookie is set.
GRANT EXECUTE ON FUNCTION increment_view_count(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION increment_view_count(UUID) TO anon;
