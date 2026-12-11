-- Blossom: explicit API grants.
--
-- Newer Supabase projects no longer give the API roles (anon, authenticated,
-- service_role) access to tables created in migrations. Grant it explicitly.
-- Row-level security still decides which rows each user can see or change;
-- these grants only open the door for RLS to do its job.
--
-- Safe to run more than once.

grant usage on schema public to anon, authenticated, service_role;

-- Server-side admin key (seed script, back-office jobs). Bypasses RLS.
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Signed-in users: every table is protected by RLS policies.
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- Signed-out visitors read nothing from the database directly.
revoke all on all tables in schema public from anon;

-- profiles: column-level access only, so email and phone never leave the
-- database through the API (own email comes from the auth session,
-- counterpart phones via contact_phone()).
revoke select, insert, update, delete on public.profiles from authenticated;
grant select (id, role, full_name, avatar_url, neighbourhood, city, province, lat, lng, employer_id, created_at)
  on public.profiles to authenticated;
grant update (full_name, phone, avatar_url, neighbourhood, city, province, lat, lng) on public.profiles to authenticated;

-- Internal helpers stay off-limits to API users.
revoke execute on function public.trust_this_transaction() from public, anon, authenticated;
revoke execute on function public.send_tier_offers(uuid, smallint) from public, anon, authenticated;

-- Tables added later get the same treatment.
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to authenticated, service_role;

-- Ask the API to reload its schema cache.
notify pgrst, 'reload schema';
