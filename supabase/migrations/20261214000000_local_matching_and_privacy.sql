-- Blossom: follow-up to payments_reviews_hardening.
--
-- 1. street addresses stay hidden until a booking is confirmed
-- 2. each family can see what it owes per booking
-- 3. emergency alerts stay local, and no longer stall on empty tiers
-- 4. Truro, Nova Scotia is the home city

-- The signed-in family's completed bookings: what they owe, what their
-- employer covers, and where payment stands.
create or replace function public.my_booking_bills()
returns table (booking_id uuid, due_cents integer, employer_cents integer, payment_status public.payment_status,
               paid_at timestamptz, receipt_url text)
language sql stable security definer set search_path = public as $$
  select b.id, public.booking_amount_due(b.id),
         coalesce(v.amount_cents - least(v.copay_cents, v.amount_cents), 0),
         p.status, p.paid_at, p.receipt_url
  from public.bookings b
  left join public.vouchers v on v.booking_id = b.id
  left join lateral (
    select * from public.payments x where x.booking_id = b.id and x.status in ('processing', 'paid', 'refunded')
    order by (x.status = 'paid') desc, x.created_at desc limit 1) p on true
  where b.parent_id = auth.uid() and b.status = 'completed'
$$;

-- Emergency alerts: the open round only reaches caregivers within 60 km, so a
-- Truro family never alerts someone in Toronto. (Circle members are unaffected.)
create or replace function public.distance_km(a_lat double precision, a_lng double precision, b_lat double precision, b_lng double precision)
returns double precision language sql immutable set search_path = public as $$
  select 2 * 6371 * asin(sqrt(least(1, sin(radians(b_lat - a_lat) / 2) ^ 2
    + cos(radians(a_lat)) * cos(radians(b_lat)) * sin(radians(b_lng - a_lng) / 2) ^ 2)))
$$;
create or replace function public.send_tier_offers(p_dispatch uuid, p_tier smallint)
returns integer language plpgsql security definer set search_path = public as $$
declare d public.dispatches; n integer;
begin
  select * into d from public.dispatches where id = p_dispatch;
  if p_tier <= 3 then
    insert into public.dispatch_offers (dispatch_id, caregiver_id, tier)
    select d.id, m.caregiver_id, p_tier
    from public.care_circle_members m join public.caregivers c on c.id = m.caregiver_id
    where m.parent_id = d.parent_id and m.tier = p_tier and c.available
      and c.hourly_rate_cents <= d.max_rate_cents and public.is_vetted(c.id)
    on conflict do nothing;
  else
    insert into public.dispatch_offers (dispatch_id, caregiver_id, tier)
    select d.id, c.id, 4
    from public.caregivers c join public.profiles cp on cp.id = c.id
      join public.profiles home on home.id = d.parent_id
    where c.available and c.hourly_rate_cents <= d.max_rate_cents and public.is_vetted(c.id)
      and public.distance_km(home.lat, home.lng, cp.lat, cp.lng) <= 60
    order by c.rating desc limit 25
    on conflict do nothing;
  end if;
  get diagnostics n = row_count;
  return n;
end $$;

-- Truro, Nova Scotia is the home city for new accounts.
alter table public.profiles alter column city set default 'Truro', alter column province set default 'NS';

-- Escalation skips tiers with nobody left to answer, straight away. Before this
-- a family with an empty circle got stuck on tier 2 until the clock ran out.
create or replace function public.advance_dispatch_unchecked(p_dispatch uuid)
returns public.dispatches language plpgsql security definer set search_path = public as $$
declare d public.dispatches; elapsed interval; target smallint; started smallint;
begin
  select * into d from public.dispatches where id = p_dispatch for update;
  if d.id is null then return null; end if;
  if d.status <> 'broadcasting' then return d; end if;
  started := d.current_tier;
  elapsed := now() - d.created_at;
  target := case when elapsed >= interval '45 minutes' then 4
                 when elapsed >= interval '35 minutes' then 3
                 when elapsed >= interval '15 minutes' then 2 else 1 end;
  while d.current_tier < 4 and (d.current_tier < target or not exists (
      select 1 from public.dispatch_offers o where o.dispatch_id = d.id and o.status = 'pending')) loop
    d.current_tier := d.current_tier + 1;
    perform public.send_tier_offers(d.id, d.current_tier);
  end loop;
  if elapsed >= interval '3 hours' or now() > d.ends_at then
    d.status := 'expired';
    update public.dispatch_offers set status = 'expired' where dispatch_id = d.id and status = 'pending';
  end if;
  update public.dispatches set current_tier = d.current_tier, status = d.status,
    tier_started_at = case when started <> d.current_tier then now() else tier_started_at end
  where id = d.id;
  return d;
end $$;

-- Street addresses: the family always sees their own; a caregiver sees one only
-- once the booking is confirmed; employers never do.
create or replace function public.booking_address(p_booking uuid)
returns text language sql stable security definer set search_path = public as $$
  select address from public.bookings where id = p_booking
    and (parent_id = auth.uid() or public.is_ops()
         or (caregiver_id = auth.uid() and status in ('confirmed', 'en_route', 'active', 'completed')))
$$;
create or replace function public.dispatch_address(p_dispatch uuid)
returns text language sql stable security definer set search_path = public as $$
  select address from public.dispatches where id = p_dispatch and parent_id = auth.uid()
$$;

-- Invoice months follow the home city's clock.
create or replace function public.generate_invoice(p_month date)
returns uuid language plpgsql security definer set search_path = public as $$
declare emp uuid := public.my_employer(); inv uuid; total bigint;
  from_ts timestamptz := date_trunc('month', p_month)::date::timestamp at time zone 'America/Halifax';
  to_ts timestamptz := (date_trunc('month', p_month) + interval '1 month')::date::timestamp at time zone 'America/Halifax';
begin
  if emp is null then raise exception 'employer admins only'; end if;
  perform 1 from public.employers where id = emp for update;  -- one invoice run at a time
  select sum(amount_cents - copay_cents) into total from public.vouchers
  where employer_id = emp and invoice_id is null and created_at >= from_ts and created_at < to_ts;
  if total is null then raise exception 'No uninvoiced care vouchers in that month.'; end if;
  insert into public.invoices (employer_id, number, period_start, period_end, amount_cents, status, issued_at, due_at)
  values (emp, 'INV-' || to_char(p_month, 'YYYYMM') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
          date_trunc('month', p_month)::date, (date_trunc('month', p_month) + interval '1 month - 1 day')::date,
          total, 'issued', now(), (now() + interval '30 days')::date)
  returning id into inv;
  update public.vouchers set invoice_id = inv
  where employer_id = emp and invoice_id is null and created_at >= from_ts and created_at < to_ts;
  return inv;
end $$;

-- ────────────────────────────── grants ───────────────────────────
-- No street address here: see booking_address() and dispatch_address().
revoke select on public.bookings from authenticated;
grant select (id, code, parent_id, caregiver_id, kind, status, starts_at, ends_at, hourly_rate_cents, notes,
              disruption, handoff_at, checkout_at, employee_id, created_at) on public.bookings to authenticated;
revoke select on public.dispatches from authenticated;
grant select (id, parent_id, scenario, starts_at, ends_at, max_rate_cents, child_ids, status, current_tier, tier_started_at,
              booking_id, matched_at, created_at) on public.dispatches to authenticated;

revoke execute on function public.my_booking_bills(), public.booking_address(uuid), public.dispatch_address(uuid) from public, anon;
grant execute on function public.my_booking_bills(), public.booking_address(uuid), public.dispatch_address(uuid) to authenticated;
revoke execute on function public.send_tier_offers(uuid, smallint), public.advance_dispatch_unchecked(uuid) from public, anon, authenticated;

-- Ask the API to reload its schema cache.
notify pgrst, 'reload schema';
