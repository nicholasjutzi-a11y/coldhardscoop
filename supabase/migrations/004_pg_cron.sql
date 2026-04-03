-- ============================================================
-- Migration 004: Automated Cleanup Job (pg_cron)
-- Deletes anonymous accounts older than 30 days that never
-- left a review. Runs nightly at 3am.
--
-- ⚠️  PREREQUISITE: You must enable the pg_cron extension in
--    Supabase Studio (Database → Extensions → pg_cron) BEFORE
--    running this migration, or it will fail.
-- ============================================================

SELECT cron.schedule(
  'cleanup-stale-anonymous-users',  -- job name (used to identify/delete it later)
  '0 3 * * *',                      -- cron expression: 3:00am every day
  $$
    DELETE FROM auth.users
    WHERE id IN (
      SELECT au.id
      FROM auth.users au
      JOIN public.profiles p ON p.id = au.id
      WHERE
        -- Only target anonymous users (not members or professionals)
        p.user_tier = 'anonymous'
        -- Only target accounts older than 30 days
        AND au.created_at < NOW() - INTERVAL '30 days'
        -- Only delete if they never submitted a review
        AND NOT EXISTS (
          SELECT 1 FROM public.reviews r WHERE r.user_id = au.id
        )
    );
  $$
);
