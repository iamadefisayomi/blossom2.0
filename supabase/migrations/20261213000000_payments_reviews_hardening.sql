-- Blossom: card payments (Stripe), reviews, and tighter permissions.
--
-- 1. payments / transfers / payout accounts. Only the server (service role,
--    from verified Stripe webhooks) writes them. Amounts are always worked out
--    here in the database, never taken from the browser.
-- 2. reviews: one per completed booking, written by the family.
-- 3. closes gaps in the first migration (see "hardening" below).

-- ───────────────────────────── payments ──────────────────────────
create type public.payment_status as enum ('pending', 'processing', 'paid', 'failed', 'cancelled', 'refunded');
create type public.transfer_status as enum ('waiting', 'sent', 'reversed');

-- Links a Blossom account to its Stripe customer. Server only.
create table public.billing_customers (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  stripe_customer_id text not null unique,
  created_at timestamptz not null default now()
);

-- A caregiver's Stripe Express account (bank details live at Stripe, not here).
create table public.payout_accounts (
  caregiver_id uuid primary key references public.caregivers (id) on delete cascade,
  stripe_account_id text not null unique,
  details_submitted boolean not null default false,
  payouts_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Money coming in: a family paying for a booking, or an employer paying an invoice.
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  payer_id uuid not null references public.profiles (id),
  booking_id uuid references public.bookings (id),
  invoice_id uuid references public.invoices (id),
  amount_cents integer not null check (amount_cents >= 50),
  fee_bps integer not null default 0 check (fee_bps between 0 and 5000),
  currency text not null default 'cad',
  status public.payment_status not null default 'pending',
  stripe_session_id text unique,
  stripe_payment_intent_id text unique,
  stripe_charge_id text,
  receipt_url text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  refunded_at timestamptz,
  check ((booking_id is null) <> (invoice_id is null))
);
create index on public.payments (payer_id, created_at desc);
create index on public.payments (booking_id);
create index on public.payments (invoice_id);
-- At most one live payment per booking and per invoice, so nobody pays twice.
create unique index payments_one_per_booking on public.payments (booking_id) where status in ('pending', 'processing', 'paid');
create unique index payments_one_per_invoice on public.payments (invoice_id) where status in ('pending', 'processing', 'paid');

-- Money going out: a caregiver's share of a payment.
create table public.transfers (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments (id) on delete cascade,
  booking_id uuid not null references public.bookings (id),
  caregiver_id uuid not null references public.caregivers (id),
  amount_cents integer not null check (amount_cents > 0),
  fee_cents integer not null default 0 check (fee_cents >= 0),
  status public.transfer_status not null default 'waiting',
  stripe_transfer_id text unique,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  unique (payment_id, booking_id)
);
create index on public.transfers (caregiver_id, created_at desc);
create index on public.transfers (status) where status = 'waiting';

-- Webhook events already handled (Stripe can deliver the same one twice).
create table public.stripe_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);

-- What the family owes for a completed booking. For employer-funded care that
-- is the copay only (the employer's invoice covers the rest).
create or replace function public.booking_amount_due(p_booking uuid)
returns integer language sql stable security definer set search_path = public as $$
  select case
    when b.status <> 'completed' then 0
    when v.id is not null then least(v.copay_cents, v.amount_cents)
    else round(public.booking_hours(b) * b.hourly_rate_cents)::integer
  end
  from public.bookings b
  left join public.vouchers v on v.booking_id = b.id
  where b.id = p_booking
$$;

-- Starts (or restarts) paying for a booking. Returns the payment to charge.
create or replace function public.open_booking_payment(p_payer uuid, p_booking uuid, p_fee_bps integer)
returns public.payments language plpgsql security definer set search_path = public as $$
declare b public.bookings; p public.payments; due integer;
begin
  select * into b from public.bookings where id = p_booking for update;
  if b.id is null or b.parent_id <> p_payer then raise exception 'not your booking'; end if;
  if b.status <> 'completed' then raise exception 'this session is not finished yet'; end if;
  due := public.booking_amount_due(p_booking);
  if due < 50 then raise exception 'nothing to pay on this booking'; end if;
  select * into p from public.payments where booking_id = p_booking and status in ('pending', 'processing', 'paid');
  if p.status in ('processing', 'paid') then raise exception 'this booking is already paid'; end if;
  if p.id is null then
    insert into public.payments (payer_id, booking_id, amount_cents, fee_bps) values (p_payer, p_booking, due, p_fee_bps) returning * into p;
  else
    update public.payments set amount_cents = due, fee_bps = p_fee_bps where id = p.id returning * into p;
  end if;
  return p;
end $$;

create or replace function public.open_invoice_payment(p_payer uuid, p_invoice uuid, p_fee_bps integer)
returns public.payments language plpgsql security definer set search_path = public as $$
declare i public.invoices; p public.payments;
begin
  select * into i from public.invoices where id = p_invoice for update;
  if i.id is null or not exists (select 1 from public.profiles where id = p_payer and role = 'employer_admin' and employer_id = i.employer_id) then
    raise exception 'not your invoice';
  end if;
  if i.status = 'paid' then raise exception 'this invoice is already paid'; end if;
  if i.amount_cents < 50 then raise exception 'nothing to pay on this invoice'; end if;
  select * into p from public.payments where invoice_id = p_invoice and status in ('pending', 'processing', 'paid');
  if p.status in ('processing', 'paid') then raise exception 'this invoice is already paid'; end if;
  if p.id is null then
    insert into public.payments (payer_id, invoice_id, amount_cents, fee_bps) values (p_payer, p_invoice, i.amount_cents, p_fee_bps) returning * into p;
  else
    update public.payments set amount_cents = i.amount_cents, fee_bps = p_fee_bps where id = p.id returning * into p;
  end if;
  return p;
end $$;

-- A payment went through: mark it paid and queue each caregiver's share.
-- Safe to call more than once.
create or replace function public.settle_payment(p_payment uuid, p_intent text, p_charge text, p_receipt text)
returns boolean language plpgsql security definer set search_path = public as $$
declare p public.payments;
begin
  select * into p from public.payments where id = p_payment for update;
  if p.id is null then raise exception 'unknown payment'; end if;
  if p.status in ('paid', 'refunded') then return false; end if;
  update public.payments set status = 'paid', paid_at = now(), stripe_payment_intent_id = p_intent,
    stripe_charge_id = p_charge, receipt_url = p_receipt where id = p.id;
  if p.booking_id is not null then
    insert into public.transfers (payment_id, booking_id, caregiver_id, amount_cents, fee_cents)
    select p.id, b.id, b.caregiver_id, p.amount_cents - f.fee, f.fee
    from public.bookings b, lateral (select floor(p.amount_cents * p.fee_bps / 10000.0)::integer as fee) f
    where b.id = p.booking_id and p.amount_cents - f.fee > 0
    on conflict do nothing;
  else
    update public.invoices set status = 'paid', paid_at = now() where id = p.invoice_id;
    insert into public.transfers (payment_id, booking_id, caregiver_id, amount_cents, fee_cents)
    select p.id, b.id, b.caregiver_id, f.net - f.fee, f.fee
    from public.vouchers v join public.bookings b on b.id = v.booking_id,
      lateral (select v.amount_cents - v.copay_cents as net,
                      floor((v.amount_cents - v.copay_cents) * p.fee_bps / 10000.0)::integer as fee) f
    where v.invoice_id = p.invoice_id and f.net - f.fee > 0
    on conflict do nothing;
  end if;
  return true;
end $$;

create or replace function public.refund_payment(p_payment uuid)
returns void language plpgsql security definer set search_path = public as $$
declare p public.payments;
begin
  update public.payments set status = 'refunded', refunded_at = now() where id = p_payment and status = 'paid' returning * into p;
  if p.id is null then return; end if;
  -- shares not sent yet will never be; sent ones are reversed at Stripe first
  update public.transfers set status = 'reversed' where payment_id = p.id;
  if p.invoice_id is not null then
    update public.invoices set status = 'issued', paid_at = null where id = p.invoice_id;
  end if;
end $$;

-- ────────────────────────────── reviews ──────────────────────────
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  caregiver_id uuid not null references public.caregivers (id) on delete cascade,
  parent_id uuid not null references public.profiles (id) on delete cascade,
  author_name text not null default '',
  rating smallint not null check (rating between 1 and 5),
  body text check (char_length(body) <= 1500),
  created_at timestamptz not null default now()
);
create index on public.reviews (caregiver_id, created_at desc);

-- The database fills in who the review is about and how the author is shown
-- ("Sarah J."), and keeps the caregiver's average up to date.
create or replace function public.guard_review_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare b public.bookings; n text;
begin
  select * into b from public.bookings where id = new.booking_id;
  if b.id is null or b.parent_id <> new.parent_id or b.status <> 'completed' then
    raise exception 'only completed bookings can be reviewed by the family who booked';
  end if;
  new.caregiver_id := b.caregiver_id;
  new.created_at := now();
  select full_name into n from public.profiles where id = new.parent_id;
  new.author_name := split_part(n, ' ', 1) || case when split_part(n, ' ', 2) <> '' then ' ' || left(split_part(n, ' ', 2), 1) || '.' else '' end;
  update public.caregivers set
    rating = round((rating * review_count + new.rating) / (review_count + 1), 2),
    review_count = review_count + 1
  where id = b.caregiver_id;
  return new;
end $$;
create trigger reviews_guard before insert on public.reviews
  for each row execute function public.guard_review_insert();

-- ───────────────────────────── hardening ─────────────────────────

-- Door PIN. The caregiver must hear it from the family at the door, so it is
-- no longer readable through the bookings table, and guesses are limited.
create or replace function public.my_handoff_pin(p_booking uuid)
returns text language sql stable security definer set search_path = public as $$
  select handoff_pin from public.bookings where id = p_booking and parent_id = auth.uid()
$$;

create table public.handoff_attempts (
  booking_id uuid primary key references public.bookings (id) on delete cascade,
  misses integer not null default 0,
  locked_until timestamptz
);

-- Returns 'ok', 'wrong' or 'locked' (an exception would undo the miss count).
create or replace function public.verify_handoff(p_booking uuid, p_pin text)
returns text language plpgsql security definer set search_path = public as $$
declare b public.bookings; a public.handoff_attempts;
begin
  select * into b from public.bookings where id = p_booking for update;
  if b.id is null or b.caregiver_id <> auth.uid() then raise exception 'not your booking'; end if;
  if b.status not in ('confirmed', 'en_route') then raise exception 'booking is not awaiting handoff'; end if;
  select * into a from public.handoff_attempts where booking_id = p_booking;
  if a.locked_until > now() then return 'locked'; end if;
  if b.handoff_pin is distinct from p_pin then
    insert into public.handoff_attempts (booking_id, misses) values (p_booking, 1)
    on conflict (booking_id) do update set misses = handoff_attempts.misses + 1,
      locked_until = case when (handoff_attempts.misses + 1) % 5 = 0 then now() + interval '15 minutes' end
    returning * into a;
    return case when a.locked_until > now() then 'locked' else 'wrong' end;
  end if;
  perform public.trust_this_transaction();
  update public.bookings set status = 'active', handoff_at = now() where id = p_booking;
  insert into public.session_events (booking_id, author_id, kind, title, body)
  values (p_booking, auth.uid(), 'handoff', 'Doorstep handoff confirmed', 'PIN verified at the door. Session started.');
  insert into public.passport_shares (parent_id, caregiver_id, booking_id, expires_at)
  values (b.parent_id, b.caregiver_id, b.id, greatest(b.ends_at, now()) + interval '2 hours');
  return 'ok';
end $$;
drop function public.confirm_handoff(uuid, text);

-- Bookings: through the API the status is the only thing either side can
-- change. Before this, a caregiver could edit the times the bill is based on.
create or replace function public.guard_booking_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_ops() or public.is_trusted() then return new; end if;
  if (to_jsonb(new) - 'status') <> (to_jsonb(old) - 'status') then
    raise exception 'only the status of a booking can be changed';
  end if;
  if new.status = old.status then return new; end if;
  if auth.uid() = old.parent_id then
    if not (new.status = 'cancelled' and old.status in ('requested', 'confirmed')) then
      raise exception 'this booking can no longer be cancelled';
    end if;
  elsif not (old.status = 'requested' and new.status in ('confirmed', 'cancelled'))
    and not (old.status = 'confirmed' and new.status = 'en_route') then
    raise exception 'use handoff/checkout to change an active session';
  end if;
  if new.status = 'confirmed' and exists (
    select 1 from public.bookings o join public.caregivers c on c.id = o.caregiver_id
    where o.caregiver_id = old.caregiver_id and o.id <> old.id and c.kind = 'independent'
      and o.status in ('confirmed', 'en_route', 'active') and o.starts_at < old.ends_at and o.ends_at > old.starts_at) then
    raise exception 'you already have a booking at that time';
  end if;
  return new;
end $$;

-- New requests: vetted, available caregivers only, a sensible window, and a
-- PIN, code and timestamps chosen here rather than by the client.
create or replace function public.guard_booking_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare c public.caregivers;
begin
  if public.is_trusted() then return new; end if;
  select * into c from public.caregivers where id = new.caregiver_id;
  if c.id is null then raise exception 'unknown caregiver'; end if;
  if not c.available or not public.is_vetted(c.id) then raise exception 'this caregiver is not taking bookings right now'; end if;
  if new.starts_at < now() - interval '5 minutes' then raise exception 'that time has already passed'; end if;
  if new.ends_at - new.starts_at > interval '24 hours' then raise exception 'a booking can be up to 24 hours long'; end if;
  new.hourly_rate_cents := c.hourly_rate_cents;
  new.status := 'requested';
  new.kind := 'standard';
  new.code := 'BL-' || nextval('public.booking_code_seq');
  new.handoff_pin := lpad((floor(random() * 10000))::int::text, 4, '0');
  new.handoff_at := null;
  new.checkout_at := null;
  new.employee_id := null;
  new.disruption := null;
  new.created_at := now();
  return new;
end $$;

-- Dispatch details (address, children) go only to the family and the
-- caregivers who were offered the job.
alter function public.advance_dispatch(uuid) rename to advance_dispatch_unchecked;
create or replace function public.advance_dispatch(p_dispatch uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_dispatch_parent(p_dispatch) and not public.is_offered_dispatch(p_dispatch) then
    raise exception 'not your request';
  end if;
  perform public.advance_dispatch_unchecked(p_dispatch);
end $$;

-- Parents acknowledge incidents; only operations close them.
create or replace function public.guard_incident_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_ops() or public.is_trusted() then return new; end if;
  if new.closed_at is distinct from old.closed_at then raise exception 'only operations can close an incident'; end if;
  return new;
end $$;
create trigger incidents_guard before update on public.incidents
  for each row execute function public.guard_incident_update();

-- Files can only be registered under the owner's own folder, and only the
-- public/ prefix can be marked public.
drop policy "owner manages files" on public.files;
create policy "owner manages files" on public.files for all using (owner_id = auth.uid())
  with check (owner_id = auth.uid() and path like '%/' || auth.uid()::text || '/%' and is_public = (path like 'public/%'));

-- Invoice totals are added up here, not sent by the employer's browser.
create or replace function public.generate_invoice(p_month date)
returns uuid language plpgsql security definer set search_path = public as $$
declare emp uuid := public.my_employer(); inv uuid; total bigint;
  from_ts timestamptz := date_trunc('month', p_month)::date::timestamp at time zone 'America/Toronto';
  to_ts timestamptz := (date_trunc('month', p_month) + interval '1 month')::date::timestamp at time zone 'America/Toronto';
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

-- Operations record invoices paid outside Stripe (cheque, EFT).
create or replace function public.mark_invoice_paid(p_invoice uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_ops() then raise exception 'operations only'; end if;
  if exists (select 1 from public.payments where invoice_id = p_invoice and status = 'processing') then
    raise exception 'a bank payment for this invoice is still processing';
  end if;
  update public.payments set status = 'cancelled' where invoice_id = p_invoice and status = 'pending';
  update public.invoices set status = 'paid', paid_at = now() where id = p_invoice and status <> 'paid';
end $$;

-- ───────────────────────────── who sees what ─────────────────────
alter table public.billing_customers enable row level security;  -- no policies: server only
alter table public.stripe_events enable row level security;      -- no policies: server only
alter table public.handoff_attempts enable row level security;   -- no policies: server only
alter table public.payout_accounts enable row level security;
alter table public.payments enable row level security;
alter table public.transfers enable row level security;
alter table public.reviews enable row level security;

create policy "caregiver reads own payout account" on public.payout_accounts for select using (caregiver_id = auth.uid());
create policy "ops read payout accounts" on public.payout_accounts for select using (public.is_ops());
create policy "payer reads own payments" on public.payments for select using (payer_id = auth.uid());
create policy "employer reads invoice payments" on public.payments for select using (
  invoice_id in (select id from public.invoices where employer_id = public.my_employer()));
create policy "ops read payments" on public.payments for select using (public.is_ops());
create policy "caregiver reads own transfers" on public.transfers for select using (caregiver_id = auth.uid());
create policy "ops read transfers" on public.transfers for select using (public.is_ops());
create policy "ops read invoices" on public.invoices for select using (public.is_ops());
create policy "signed-in users read reviews" on public.reviews for select to authenticated using (true);
create policy "family reviews own booking" on public.reviews for insert with check (parent_id = auth.uid());
create policy "ops remove reviews" on public.reviews for delete using (public.is_ops());

-- ───────────────────────────── API grants ────────────────────────
-- Column-level grants: signed-in users can only write what the app lets them edit.
revoke select, insert, update, delete on public.bookings from authenticated;
grant select (id, code, parent_id, caregiver_id, kind, status, starts_at, ends_at, hourly_rate_cents, address, notes,
              disruption, handoff_at, checkout_at, employee_id, created_at) on public.bookings to authenticated;
grant insert (parent_id, caregiver_id, starts_at, ends_at, address, notes, hourly_rate_cents) on public.bookings to authenticated;
grant update (status) on public.bookings to authenticated;

revoke insert, update, delete on public.caregivers from authenticated;
grant update (headline, bio, hourly_rate_cents, years_experience, infant_experience, languages, philosophies, specialties,
              rece_number, available) on public.caregivers to authenticated;

revoke insert, update, delete on public.dispatches, public.dispatch_offers from authenticated;
grant update (status) on public.dispatches to authenticated;
grant update (status, responded_at) on public.dispatch_offers to authenticated;

revoke update, delete on public.incidents, public.session_events, public.messages from authenticated;
grant update (parent_acknowledged_at, closed_at) on public.incidents to authenticated;

revoke insert, update, delete on public.employees from authenticated;
grant insert (employer_id, full_name, email, title, department, hub, tier, allotment_days) on public.employees to authenticated;
grant update (full_name, title, department, hub, tier, allotment_days, status) on public.employees to authenticated;
grant delete on public.employees to authenticated;

revoke insert, update, delete on public.vouchers, public.invoices, public.employers from authenticated;
grant update (audited) on public.vouchers to authenticated;
grant update (name, hq_city, business_number, pool_budget_cents, standard_days, executive_days, parental_days, copay_cents)
  on public.employers to authenticated;

revoke all on public.billing_customers, public.stripe_events, public.handoff_attempts from anon, authenticated;
revoke all on public.payout_accounts, public.payments, public.transfers, public.reviews from anon, authenticated;
grant select on public.payout_accounts, public.payments, public.transfers, public.reviews to authenticated;
grant insert (booking_id, parent_id, rating, body) on public.reviews to authenticated;
grant delete on public.reviews to authenticated;
grant all on public.billing_customers, public.stripe_events, public.handoff_attempts, public.payout_accounts, public.payments,
  public.transfers, public.reviews to service_role;

-- Money functions: the server only.
revoke execute on function public.open_booking_payment(uuid, uuid, integer), public.open_invoice_payment(uuid, uuid, integer),
  public.settle_payment(uuid, text, text, text), public.refund_payment(uuid), public.booking_amount_due(uuid),
  public.advance_dispatch_unchecked(uuid), public.guard_review_insert(), public.guard_incident_update()
  from public, anon, authenticated;
grant execute on function public.open_booking_payment(uuid, uuid, integer), public.open_invoice_payment(uuid, uuid, integer),
  public.settle_payment(uuid, text, text, text), public.refund_payment(uuid), public.booking_amount_due(uuid) to service_role;

revoke execute on function public.my_handoff_pin(uuid), public.verify_handoff(uuid, text), public.advance_dispatch(uuid),
  public.generate_invoice(date), public.mark_invoice_paid(uuid) from public, anon;
grant execute on function public.my_handoff_pin(uuid), public.verify_handoff(uuid, text), public.advance_dispatch(uuid),
  public.generate_invoice(date), public.mark_invoice_paid(uuid) to authenticated;

-- ───────────────────────────── speed ─────────────────────────────
create index if not exists care_circle_members_caregiver_idx on public.care_circle_members (caregiver_id);
create index if not exists dispatches_parent_idx on public.dispatches (parent_id, created_at desc);
create index if not exists dispatch_offers_caregiver_idx on public.dispatch_offers (caregiver_id, status);
create index if not exists conversations_caregiver_idx on public.conversations (caregiver_id, last_message_at desc);
create index if not exists incidents_booking_idx on public.incidents (booking_id);
create index if not exists employees_profile_idx on public.employees (profile_id);
create index if not exists bookings_employee_idx on public.bookings (employee_id) where employee_id is not null;
create index if not exists vouchers_employer_idx on public.vouchers (employer_id, created_at desc);
create index if not exists vouchers_booking_idx on public.vouchers (booking_id);
create index if not exists vouchers_invoice_idx on public.vouchers (invoice_id);
create index if not exists invoices_employer_idx on public.invoices (employer_id, period_start desc);
create index if not exists passport_shares_parent_idx on public.passport_shares (parent_id);
