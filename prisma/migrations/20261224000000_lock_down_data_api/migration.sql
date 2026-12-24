-- The app reads and writes tables only through Prisma, which connects as the
-- table owner. The browser uses Supabase for Auth and Storage only, so the
-- anon and authenticated roles need no access to the public schema's tables.
--
-- Do not add FORCE ROW LEVEL SECURITY: it also applies to the table owner.

do $$ declare t record; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;

-- anon and authenticated exist on Supabase only, not on the plain Postgres that
-- CI and Prisma's shadow database use.
do $$ begin
  if exists (select from pg_roles where rolname = 'anon')
     and exists (select from pg_roles where rolname = 'authenticated') then
    revoke all on all tables in schema public from anon, authenticated;
    revoke all on all sequences in schema public from anon, authenticated;
    alter default privileges in schema public revoke all on tables from anon, authenticated;
    alter default privileges in schema public revoke all on sequences from anon, authenticated;
  end if;
end $$;
