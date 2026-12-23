-- Lock every table from Supabase's public Data API (anon / authenticated keys).
-- The backend connects as the postgres role, which bypasses RLS.
-- Copy this block to the end of every future migration.
DO $$ DECLARE t record; BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = current_schema() LOOP
    EXECUTE format('ALTER TABLE %I.%I ENABLE ROW LEVEL SECURITY', current_schema(), t.tablename);
  END LOOP;
END $$;
