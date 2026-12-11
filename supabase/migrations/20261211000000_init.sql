-- Blossom — initial schema
-- Childcare marketplace: parents, caregivers, employers, trust & safety ops.
-- Every table has row-level security. Privileged transitions (accepting a
-- dispatch, confirming a handoff, reviewing credentials) go through
-- SECURITY DEFINER functions that check the caller themselves.

create extension if not exists pgcrypto;

-- ───────────────────────────── enums ─────────────────────────────
create type public.user_role as enum ('parent', 'caregiver', 'employer_admin', 'ops_admin');
create type public.caregiver_kind as enum ('independent', 'agency');
create type public.credential_type as enum ('vsc', 'first_aid', 'cpr', 'rece', 'gov_id', 'other');
create type public.credential_status as enum ('pending', 'verified', 'renewal_sent', 'flagged', 'rejected');
create type public.booking_status as enum ('requested', 'confirmed', 'en_route', 'active', 'completed', 'cancelled');
create type public.booking_kind as enum ('standard', 'emergency');
create type public.event_kind as enum ('handoff', 'meal', 'nap', 'activity', 'milestone', 'incident', 'note', 'checkout');
create type public.dispatch_scenario as enum ('snow_day', 'work_emergency', 'caregiver_sick', 'extended');
create type public.dispatch_status as enum ('broadcasting', 'matched', 'cancelled', 'expired');
create type public.offer_status as enum ('pending', 'accepted', 'declined', 'expired');
create type public.incident_severity as enum ('minor', 'major', 'critical');
create type public.employee_status as enum ('active', 'pending', 'exhausted', 'suspended');
create type public.benefit_tier as enum ('standard', 'executive', 'parental');
create type public.invoice_status as enum ('draft', 'issued', 'paid', 'overdue');
create type public.file_kind as enum ('avatar', 'child_photo', 'session_photo', 'credential_doc', 'message_attachment', 'incident_photo');

-- ─────────────────────────── employers ───────────────────────────
create table public.employers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  hq_city text,
  business_number text,
  pool_budget_cents bigint not null default 0,
  standard_days numeric(5,1) not null default 10,
  executive_days numeric(5,1) not null default 15,
  parental_days numeric(5,1) not null default 20,
  copay_cents integer not null default 1500,
  created_at timestamptz not null default now()
);

-- ─────────────────────────── profiles ────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'parent',
  full_name text not null default '',
  email text,
  phone text,
  avatar_url text,
  neighbourhood text,
  city text default 'Toronto',
  province text default 'ON',
  lat double precision,
  lng double precision,
  employer_id uuid references public.employers (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.caregivers (
  id uuid primary key references public.profiles (id) on delete cascade,
  kind public.caregiver_kind not null default 'independent',
  headline text,
  bio text,
  hourly_rate_cents integer not null default 2500 check (hourly_rate_cents > 0),
  years_experience integer not null default 0,
  infant_experience boolean not null default false,
  languages text[] not null default '{English}',
  philosophies text[] not null default '{}',
  specialties text[] not null default '{}',
  rece_number text,
  rating numeric(3,2) not null default 0,
  review_count integer not null default 0,
  repeat_families integer not null default 0,
  available boolean not null default true,
  insured_amount_cents bigint,
  created_at timestamptz not null default now()
);

-- Signup: create a profile. Only parent/caregiver/employer_admin can be
-- self-selected; ops_admin is granted manually in the database.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  requested text := coalesce(new.raw_user_meta_data ->> 'role', 'parent');
  r public.user_role;
begin
  r := case when requested in ('parent', 'caregiver', 'employer_admin')
            then requested::public.user_role else 'parent' end;
  insert into public.profiles (id, role, full_name, email)
  values (new.id, r, coalesce(new.raw_user_meta_data ->> 'full_name', ''), new.email);
  if r = 'caregiver' then
    insert into public.caregivers (id) values (new.id);
  end if;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Role helpers (security definer so policies can call them without recursion)
create or replace function public.my_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_ops()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'ops_admin' from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.my_employer()
returns uuid language sql stable security definer set search_path = public as $$
  select employer_id from public.profiles where id = auth.uid() and role = 'employer_admin'
$$;

-- True inside our own SECURITY DEFINER transitions, and for service-role /
-- SQL-editor sessions (no JWT user), so guard triggers let those through.
create or replace function public.is_trusted()
returns boolean language sql stable as $$
  select auth.uid() is null or coalesce(current_setting('blossom.trusted', true), '') = 'on'
$$;

create or replace function public.trust_this_transaction()
returns void language sql as $$ select set_config('blossom.trusted', 'on', true) $$;
revoke execute on function public.trust_this_transaction() from public, anon, authenticated;

-- Stop users from promoting themselves or moving employer.
create or replace function public.guard_profile_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_trusted() and not public.is_ops() and (new.role <> old.role or new.employer_id is distinct from old.employer_id) then
    raise exception 'role and employer can only be changed by operations';
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

-- ─────────────────────────── credentials ─────────────────────────
create table public.credentials (
  id uuid primary key default gen_random_uuid(),
  caregiver_id uuid not null references public.caregivers (id) on delete cascade,
  type public.credential_type not null,
  title text not null,
  issuer text,
  reference text,
  issued_on date,
  expires_on date,
  status public.credential_status not null default 'pending',
  risk_score numeric(4,2),
  document_path text,
  review_note text,
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.credentials (caregiver_id);
create index on public.credentials (status);

-- Caregivers may only submit or edit their own pending credentials; review
-- fields are written by ops through review_credential().
create or replace function public.guard_credential_write()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_ops() or public.is_trusted() then return new; end if;
  new.status := 'pending';
  new.risk_score := null;
  new.reviewed_by := null;
  new.reviewed_at := null;
  new.review_note := null;
  return new;
end $$;
create trigger credentials_guard before insert or update on public.credentials
  for each row execute function public.guard_credential_write();

-- A caregiver is "vetted" when they hold a verified, unexpired police
-- Vulnerable Sector Check and a first-aid/CPR certificate.
create or replace function public.is_vetted(cg uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.credentials c where c.caregiver_id = cg and c.type = 'vsc'
                   and c.status = 'verified' and (c.expires_on is null or c.expires_on >= current_date))
     and exists (select 1 from public.credentials c where c.caregiver_id = cg and c.type in ('first_aid', 'cpr')
                   and c.status = 'verified' and (c.expires_on is null or c.expires_on >= current_date))
$$;

-- ───────────────────────── family & passport ─────────────────────
create table public.children (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles (id) on delete cascade,
  first_name text not null,
  last_name text,
  birth_date date not null,
  photo_path text,
  allergies text,
  allergy_severe boolean not null default false,
  medical_notes text,
  sleep_routine text,
  comfort_items text,
  household_rules text,
  feeding_notes text,
  created_at timestamptz not null default now()
);
create index on public.children (parent_id);

create table public.family_contacts (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  relation text not null,
  phone text,
  note text,
  authorized_pickup boolean not null default false,
  escalation_order integer,
  created_at timestamptz not null default now()
);
create index on public.family_contacts (parent_id);

-- Time-bound consent: while active, the caregiver can read this family's
-- children and contacts (CARE-001).
create table public.passport_shares (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles (id) on delete cascade,
  caregiver_id uuid not null references public.caregivers (id) on delete cascade,
  booking_id uuid,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.passport_shares (caregiver_id, parent_id);

create or replace function public.has_passport_access(p_parent uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.passport_shares s
                 where s.parent_id = p_parent and s.caregiver_id = auth.uid()
                   and s.revoked_at is null and s.expires_at > now())
$$;

-- ─────────────────────────── care circles ────────────────────────
create table public.care_circle_members (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles (id) on delete cascade,
  caregiver_id uuid not null references public.caregivers (id) on delete cascade,
  tier smallint not null default 1 check (tier between 1 and 3),
  priority smallint not null default 1,
  note text,
  created_at timestamptz not null default now(),
  unique (parent_id, caregiver_id)
);

create table public.circle_settings (
  parent_id uuid primary key references public.profiles (id) on delete cascade,
  max_rate_cents integer not null default 3500,
  auto_confirm boolean not null default true,
  voice_call boolean not null default true,
  home_address text
);

-- ───────────────────────────── bookings ──────────────────────────
create sequence public.booking_code_seq start 8900;
create sequence public.voucher_code_seq start 8900;

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('BL-' || nextval('public.booking_code_seq')),
  parent_id uuid not null references public.profiles (id) on delete cascade,
  caregiver_id uuid not null references public.caregivers (id),
  kind public.booking_kind not null default 'standard',
  status public.booking_status not null default 'requested',
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  hourly_rate_cents integer not null,
  address text,
  notes text,
  disruption public.dispatch_scenario,
  handoff_pin text not null default lpad((floor(random() * 10000))::int::text, 4, '0'),
  handoff_at timestamptz,
  checkout_at timestamptz,
  employee_id uuid,
  created_at timestamptz not null default now()
);
create index on public.bookings (parent_id, starts_at desc);
create index on public.bookings (caregiver_id, starts_at desc);

create table public.booking_children (
  booking_id uuid not null references public.bookings (id) on delete cascade,
  child_id uuid not null references public.children (id) on delete cascade,
  primary key (booking_id, child_id)
);

-- Hours billed: actual handoff→checkout when both exist, otherwise scheduled.
create or replace function public.booking_hours(b public.bookings)
returns numeric language sql immutable as $$
  select round(extract(epoch from (coalesce(b.checkout_at, b.ends_at) - coalesce(b.handoff_at, b.starts_at))) / 3600.0, 2)
$$;

create or replace function public.is_booking_party(b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.bookings where id = b and (parent_id = auth.uid() or caregiver_id = auth.uid()))
$$;

-- Parents can only move their bookings to cancelled; caregivers drive the
-- rest of the lifecycle through functions below. Prices and parties are fixed.
create or replace function public.guard_booking_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_ops() or public.is_trusted() then return new; end if;
  if new.parent_id <> old.parent_id or new.caregiver_id <> old.caregiver_id
     or new.hourly_rate_cents <> old.hourly_rate_cents or new.handoff_pin <> old.handoff_pin then
    raise exception 'booking parties, rate and PIN are immutable';
  end if;
  if auth.uid() = old.parent_id and new.status <> old.status and new.status <> 'cancelled' then
    raise exception 'parents can only cancel bookings';
  end if;
  if auth.uid() = old.caregiver_id and new.status <> old.status
     and not (old.status = 'requested' and new.status in ('confirmed', 'cancelled'))
     and not (old.status = 'confirmed' and new.status = 'en_route') then
    raise exception 'use handoff/checkout to change an active session';
  end if;
  return new;
end $$;
create trigger bookings_guard before update on public.bookings
  for each row execute function public.guard_booking_update();

create or replace function public.guard_booking_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_trusted() then return new; end if;
  select hourly_rate_cents into new.hourly_rate_cents from public.caregivers where id = new.caregiver_id;
  if new.hourly_rate_cents is null then raise exception 'unknown caregiver'; end if;
  new.status := 'requested';
  new.kind := 'standard';
  new.handoff_at := null;
  new.checkout_at := null;
  new.employee_id := null;
  return new;
end $$;
create trigger bookings_guard_insert before insert on public.bookings
  for each row execute function public.guard_booking_insert();

-- Caregiver enters the family's 4-digit PIN at the door → session active,
-- passport shared until end of booking + 2h.
create or replace function public.confirm_handoff(p_booking uuid, p_pin text)
returns void language plpgsql security definer set search_path = public as $$
declare b public.bookings;
begin
  select * into b from public.bookings where id = p_booking for update;
  if b.id is null or b.caregiver_id <> auth.uid() then raise exception 'not your booking'; end if;
  if b.status not in ('confirmed', 'en_route') then raise exception 'booking is not awaiting handoff'; end if;
  if b.handoff_pin <> p_pin then raise exception 'incorrect PIN'; end if;
  perform public.trust_this_transaction();
  update public.bookings set status = 'active', handoff_at = now() where id = p_booking;
  insert into public.session_events (booking_id, author_id, kind, title, body)
  values (p_booking, auth.uid(), 'handoff', 'Doorstep handoff confirmed', 'PIN verified at the door. Session started.');
  insert into public.passport_shares (parent_id, caregiver_id, booking_id, expires_at)
  values (b.parent_id, b.caregiver_id, b.id, greatest(b.ends_at, now()) + interval '2 hours');
end $$;


create table public.session_events (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  author_id uuid not null references public.profiles (id),
  kind public.event_kind not null default 'note',
  title text not null,
  body text,
  photo_path text,
  occurred_at timestamptz not null default now()
);
create index on public.session_events (booking_id, occurred_at);

create table public.incidents (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  caregiver_id uuid not null references public.caregivers (id),
  child_id uuid references public.children (id) on delete set null,
  severity public.incident_severity not null default 'minor',
  summary text not null,
  details text,
  photo_path text,
  parent_acknowledged_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now()
);

-- ─────────────────────── emergency dispatch ──────────────────────
create table public.dispatches (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles (id) on delete cascade,
  scenario public.dispatch_scenario not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  address text not null,
  max_rate_cents integer not null,
  child_ids uuid[] not null default '{}',
  status public.dispatch_status not null default 'broadcasting',
  current_tier smallint not null default 1,
  tier_started_at timestamptz not null default now(),
  booking_id uuid references public.bookings (id),
  matched_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.passport_shares add constraint passport_shares_booking_fk
  foreign key (booking_id) references public.bookings (id) on delete cascade;

create table public.dispatch_offers (
  id uuid primary key default gen_random_uuid(),
  dispatch_id uuid not null references public.dispatches (id) on delete cascade,
  caregiver_id uuid not null references public.caregivers (id) on delete cascade,
  tier smallint not null,
  status public.offer_status not null default 'pending',
  sent_at timestamptz not null default now(),
  responded_at timestamptz,
  unique (dispatch_id, caregiver_id)
);

-- Send offers for a tier to circle members within the budget cap.
create or replace function public.send_tier_offers(p_dispatch uuid, p_tier smallint)
returns integer language plpgsql security definer set search_path = public as $$
declare d public.dispatches; n integer;
begin
  select * into d from public.dispatches where id = p_dispatch;
  insert into public.dispatch_offers (dispatch_id, caregiver_id, tier)
  select d.id, m.caregiver_id, p_tier
  from public.care_circle_members m join public.caregivers c on c.id = m.caregiver_id
  where p_tier <= 3 and m.parent_id = d.parent_id and m.tier = p_tier and c.available
    and c.hourly_rate_cents <= d.max_rate_cents and public.is_vetted(c.id)
  on conflict do nothing;
  get diagnostics n = row_count;
  if p_tier = 4 then
    -- open marketplace: any vetted, available caregiver within budget
    insert into public.dispatch_offers (dispatch_id, caregiver_id, tier)
    select d.id, c.id, 4 from public.caregivers c
    where c.available and c.hourly_rate_cents <= d.max_rate_cents and public.is_vetted(c.id)
    order by c.rating desc limit 25
    on conflict do nothing;
  else
    return n;
  end if;
  get diagnostics n = row_count;
  return n;
end $$;

-- Parent triggers a dispatch (SAFE-002).
create or replace function public.start_dispatch(
  p_scenario public.dispatch_scenario, p_starts timestamptz, p_ends timestamptz,
  p_address text, p_max_rate integer, p_children uuid[])
returns uuid language plpgsql security definer set search_path = public as $$
declare d_id uuid;
begin
  if public.my_role() is distinct from 'parent' then raise exception 'only parents can dispatch'; end if;
  if exists (select 1 from unnest(p_children) c where c not in (select id from public.children where parent_id = auth.uid())) then
    raise exception 'unknown child';
  end if;
  insert into public.dispatches (parent_id, scenario, starts_at, ends_at, address, max_rate_cents, child_ids)
  values (auth.uid(), p_scenario, p_starts, p_ends, p_address, p_max_rate, p_children)
  returning id into d_id;
  perform public.send_tier_offers(d_id, 1::smallint);
  return d_id;
end $$;

-- Escalate: tier 1 gets 15 minutes, tier 2 until 35 minutes, then tier 3.
-- Idempotent — called whenever the parent's or a caregiver's page loads.
create or replace function public.advance_dispatch(p_dispatch uuid)
returns public.dispatches language plpgsql security definer set search_path = public as $$
declare d public.dispatches; elapsed interval; target smallint;
begin
  select * into d from public.dispatches where id = p_dispatch for update;
  if d.id is null then return null; end if;
  if d.status <> 'broadcasting' then return d; end if;
  elapsed := now() - d.created_at;
  target := case when elapsed >= interval '45 minutes' then 4
                 when elapsed >= interval '35 minutes' then 3
                 when elapsed >= interval '15 minutes' then 2 else 1 end;
  -- also escalate early if every offer of the current tier was declined / none existed
  if target = d.current_tier and d.current_tier < 4 and not exists (
       select 1 from public.dispatch_offers o where o.dispatch_id = d.id and o.status = 'pending') then
    target := d.current_tier + 1;
  end if;
  while d.current_tier < target loop
    d.current_tier := d.current_tier + 1;
    perform public.send_tier_offers(d.id, d.current_tier);
  end loop;
  if elapsed >= interval '3 hours' or now() > d.ends_at then d.status := 'expired';
    update public.dispatch_offers set status = 'expired' where dispatch_id = d.id and status = 'pending';
  end if;
  update public.dispatches set current_tier = d.current_tier, status = d.status,
    tier_started_at = case when current_tier <> d.current_tier then now() else tier_started_at end
  where id = d.id;
  return d;
end $$;

-- First caregiver to accept wins; creates the emergency booking.
create or replace function public.accept_dispatch_offer(p_offer uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare o public.dispatch_offers; d public.dispatches; rate integer; b_id uuid; c uuid;
begin
  select * into o from public.dispatch_offers where id = p_offer for update;
  if o.id is null or o.caregiver_id <> auth.uid() then raise exception 'not your offer'; end if;
  select * into d from public.dispatches where id = o.dispatch_id for update;
  if d.status <> 'broadcasting' or o.status <> 'pending' then raise exception 'this request has already been filled'; end if;
  select hourly_rate_cents into rate from public.caregivers where id = o.caregiver_id;
  perform public.trust_this_transaction();
  insert into public.bookings (parent_id, caregiver_id, kind, status, starts_at, ends_at, hourly_rate_cents, address, disruption, employee_id)
  values (d.parent_id, o.caregiver_id, 'emergency', 'confirmed', d.starts_at, d.ends_at, least(rate, d.max_rate_cents), d.address, d.scenario,
          (select e.id from public.employees e where e.profile_id = d.parent_id and e.status = 'active' limit 1))
  returning id into b_id;
  foreach c in array d.child_ids loop
    insert into public.booking_children values (b_id, c);
  end loop;
  update public.dispatch_offers set status = 'accepted', responded_at = now() where id = o.id;
  update public.dispatch_offers set status = 'expired' where dispatch_id = d.id and id <> o.id and status = 'pending';
  update public.dispatches set status = 'matched', booking_id = b_id, matched_at = now() where id = d.id;
  return b_id;
end $$;

-- ───────────────────────────── messaging ─────────────────────────
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles (id) on delete cascade,
  caregiver_id uuid not null references public.caregivers (id) on delete cascade,
  last_message_at timestamptz not null default now(),
  unique (parent_id, caregiver_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id),
  body text not null default '',
  attachment_path text,
  created_at timestamptz not null default now()
);
create index on public.messages (conversation_id, created_at);

create or replace function public.touch_conversation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.conversations set last_message_at = new.created_at where id = new.conversation_id;
  return new;
end $$;
create trigger messages_touch after insert on public.messages
  for each row execute function public.touch_conversation();

-- ───────────────────────────── enterprise ────────────────────────
create table public.employees (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references public.employers (id) on delete cascade,
  profile_id uuid references public.profiles (id) on delete set null,
  full_name text not null,
  email text not null,
  title text,
  department text not null default 'General',
  hub text not null default 'Toronto HQ',
  tier public.benefit_tier not null default 'standard',
  allotment_days numeric(5,1) not null default 10,
  used_days numeric(5,1) not null default 0,
  status public.employee_status not null default 'pending',
  created_at timestamptz not null default now(),
  unique (employer_id, email)
);

create table public.employee_dependents (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees (id) on delete cascade,
  name text not null,
  birth_date date,
  verified boolean not null default false
);

create table public.vouchers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('BV-' || nextval('public.voucher_code_seq')),
  employer_id uuid not null references public.employers (id) on delete cascade,
  employee_id uuid not null references public.employees (id) on delete cascade,
  booking_id uuid references public.bookings (id) on delete set null,
  hours numeric(5,2) not null,
  amount_cents integer not null,
  copay_cents integer not null default 0,
  reason text not null default 'standard',
  hub text,
  invoice_id uuid,
  audited boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references public.employers (id) on delete cascade,
  number text not null unique,
  period_start date not null,
  period_end date not null,
  amount_cents bigint not null default 0,
  status public.invoice_status not null default 'draft',
  issued_at timestamptz,
  due_at date,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.vouchers add constraint vouchers_invoice_fk foreign key (invoice_id) references public.invoices (id) on delete set null;

-- Caregiver ends the session (needs the enterprise tables for vouchers).
create or replace function public.checkout_session(p_booking uuid, p_summary text)
returns void language plpgsql security definer set search_path = public as $$
declare b public.bookings; e public.employees; emp public.employers; hrs numeric;
begin
  select * into b from public.bookings where id = p_booking for update;
  if b.id is null or b.caregiver_id <> auth.uid() then raise exception 'not your booking'; end if;
  if b.status <> 'active' then raise exception 'session is not active'; end if;
  perform public.trust_this_transaction();
  update public.bookings set status = 'completed', checkout_at = now() where id = p_booking returning * into b;
  insert into public.session_events (booking_id, author_id, kind, title, body)
  values (p_booking, auth.uid(), 'checkout', 'Checkout & daily debrief', coalesce(nullif(p_summary, ''), 'Session completed.'));
  update public.passport_shares set expires_at = least(expires_at, now() + interval '30 minutes')
  where booking_id = p_booking and revoked_at is null;
  -- employer-sponsored booking → voucher for the employer's audit ledger
  if b.employee_id is not null then
    select * into e from public.employees where id = b.employee_id;
    select * into emp from public.employers where id = e.employer_id;
    hrs := public.booking_hours(b);
    insert into public.vouchers (employer_id, employee_id, booking_id, hours, amount_cents, copay_cents, reason, hub)
    values (e.employer_id, e.id, b.id, hrs, round(hrs * b.hourly_rate_cents), emp.copay_cents,
            coalesce(b.disruption::text, 'standard'), e.hub);
    update public.employees set used_days = used_days + 1,
      status = case when used_days + 1 >= allotment_days then 'exhausted'::public.employee_status else status end
    where id = e.id;
  end if;
end $$;

grant execute on function public.checkout_session(uuid, text) to authenticated;

-- Link a new parent account to their employer's roster by email.
create or replace function public.link_employee_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role = 'parent' and new.email is not null then
    update public.employees set profile_id = new.id, status = case when status = 'pending' then 'active' else status end
    where lower(email) = lower(new.email) and profile_id is null;
  end if;
  return new;
end $$;
create trigger profiles_link_employee after insert on public.profiles
  for each row execute function public.link_employee_profile();

-- ───────────────────────────── files ─────────────────────────────
-- Every object stored in Bunny is registered here. Private files are served
-- through /api/files, which reads this table with the caller's session, so
-- these policies decide who can open each file.
create table public.files (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  kind public.file_kind not null,
  path text not null unique,
  is_public boolean not null default false,
  content_type text,
  size_bytes integer,
  booking_id uuid references public.bookings (id) on delete cascade,
  child_id uuid references public.children (id) on delete cascade,
  conversation_id uuid references public.conversations (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Policy helpers (security definer: they read without triggering other
-- tables' policies, which avoids recursive policy evaluation)
create or replace function public.is_dispatch_parent(p_dispatch uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.dispatches where id = p_dispatch and parent_id = auth.uid())
$$;
create or replace function public.is_offered_dispatch(p_dispatch uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.dispatch_offers where dispatch_id = p_dispatch and caregiver_id = auth.uid())
$$;
create or replace function public.is_counterpart(p_profile uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.bookings b where (b.parent_id = auth.uid() and b.caregiver_id = p_profile)
                                                or (b.caregiver_id = auth.uid() and b.parent_id = p_profile))
      or exists (select 1 from public.dispatch_offers o join public.dispatches d on d.id = o.dispatch_id
                 where o.caregiver_id = auth.uid() and d.parent_id = p_profile)
      or exists (select 1 from public.conversations c where (c.parent_id = auth.uid() and c.caregiver_id = p_profile)
                                                       or (c.caregiver_id = auth.uid() and c.parent_id = p_profile))
$$;
create or replace function public.is_conversation_member(p_conv uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.conversations c where c.id = p_conv and (c.parent_id = auth.uid() or c.caregiver_id = auth.uid()))
$$;

-- Phone numbers are only visible to yourself and your booking counterparts.
create or replace function public.contact_phone(p_profile uuid)
returns text language sql stable security definer set search_path = public as $$
  select phone from public.profiles where id = p_profile
    and (p_profile = auth.uid() or public.is_counterpart(p_profile) or public.is_ops())
$$;
grant execute on function public.contact_phone(uuid) to authenticated;

-- ─────────────────────────── row level security ──────────────────
alter table public.employers enable row level security;
alter table public.profiles enable row level security;
alter table public.caregivers enable row level security;
alter table public.credentials enable row level security;
alter table public.children enable row level security;
alter table public.family_contacts enable row level security;
alter table public.passport_shares enable row level security;
alter table public.care_circle_members enable row level security;
alter table public.circle_settings enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_children enable row level security;
alter table public.session_events enable row level security;
alter table public.incidents enable row level security;
alter table public.dispatches enable row level security;
alter table public.dispatch_offers enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.employees enable row level security;
alter table public.employee_dependents enable row level security;
alter table public.vouchers enable row level security;
alter table public.invoices enable row level security;
alter table public.files enable row level security;

-- employers
create policy "employer admins read their employer" on public.employers for select
  using (id = public.my_employer() or public.is_ops());
create policy "employer admins update their employer" on public.employers for update
  using (id = public.my_employer()) with check (id = public.my_employer());

-- profiles: own row; caregiver profiles are public to signed-in users;
-- booking counterparts can see each other.
create policy "read own profile" on public.profiles for select using (id = auth.uid());
create policy "signed-in users read caregiver profiles" on public.profiles for select
  to authenticated using (role = 'caregiver');
create policy "counterparts read each other" on public.profiles for select using (public.is_counterpart(id));
create policy "ops read profiles" on public.profiles for select using (public.is_ops());
create policy "update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- caregivers
create policy "signed-in users browse caregivers" on public.caregivers for select to authenticated using (true);
create policy "caregiver updates self" on public.caregivers for update using (id = auth.uid()) with check (id = auth.uid());

-- credentials: own, ops; parents see verified ones (badges)
create policy "caregiver manages own credentials" on public.credentials for all
  using (caregiver_id = auth.uid()) with check (caregiver_id = auth.uid());
create policy "signed-in users see verified credentials" on public.credentials for select
  to authenticated using (status = 'verified');
create policy "ops manage credentials" on public.credentials for all using (public.is_ops()) with check (public.is_ops());

-- children / contacts: parent owns; caregiver with active passport share reads
create policy "parent manages children" on public.children for all
  using (parent_id = auth.uid()) with check (parent_id = auth.uid());
create policy "caregiver reads shared children" on public.children for select using (public.has_passport_access(parent_id));
create policy "parent manages contacts" on public.family_contacts for all
  using (parent_id = auth.uid()) with check (parent_id = auth.uid());
create policy "caregiver reads shared contacts" on public.family_contacts for select using (public.has_passport_access(parent_id));

create policy "parent manages shares" on public.passport_shares for all
  using (parent_id = auth.uid()) with check (parent_id = auth.uid());
create policy "caregiver sees own shares" on public.passport_shares for select using (caregiver_id = auth.uid());

-- circles
create policy "parent manages circle" on public.care_circle_members for all
  using (parent_id = auth.uid()) with check (parent_id = auth.uid());
create policy "caregiver sees circles they are in" on public.care_circle_members for select using (caregiver_id = auth.uid());
create policy "parent manages circle settings" on public.circle_settings for all
  using (parent_id = auth.uid()) with check (parent_id = auth.uid());

-- bookings
create policy "parties read bookings" on public.bookings for select
  using (parent_id = auth.uid() or caregiver_id = auth.uid() or public.is_ops());
create policy "parent requests booking" on public.bookings for insert
  with check (parent_id = auth.uid() and status = 'requested' and public.my_role() = 'parent');
create policy "parties update bookings" on public.bookings for update
  using (parent_id = auth.uid() or caregiver_id = auth.uid());
create policy "employer reads sponsored bookings" on public.bookings for select using (
  employee_id in (select id from public.employees where employer_id = public.my_employer()));

create policy "parties read booking children" on public.booking_children for select using (public.is_booking_party(booking_id));
create policy "parent attaches children" on public.booking_children for insert with check (
  exists (select 1 from public.bookings b where b.id = booking_id and b.parent_id = auth.uid())
  and exists (select 1 from public.children c where c.id = child_id and c.parent_id = auth.uid()));

-- session timeline: both parties read; caregiver posts during an active
-- session; parent may post notes
create policy "parties read events" on public.session_events for select using (public.is_booking_party(booking_id) or public.is_ops());
create policy "parties post events" on public.session_events for insert with check (
  author_id = auth.uid() and kind not in ('handoff', 'checkout')
  and exists (select 1 from public.bookings b where b.id = booking_id
              and ((b.caregiver_id = auth.uid() and b.status = 'active')
                   or (b.parent_id = auth.uid() and session_events.kind = 'note'))));

-- incidents
create policy "parties read incidents" on public.incidents for select using (public.is_booking_party(booking_id) or public.is_ops());
create policy "caregiver logs incident" on public.incidents for insert with check (
  caregiver_id = auth.uid() and exists (select 1 from public.bookings b where b.id = booking_id and b.caregiver_id = auth.uid()));
create policy "parent acknowledges incident" on public.incidents for update using (
  exists (select 1 from public.bookings b where b.id = booking_id and b.parent_id = auth.uid()));
create policy "ops manage incidents" on public.incidents for update using (public.is_ops());

-- dispatch
create policy "parent reads dispatches" on public.dispatches for select using (parent_id = auth.uid());
create policy "parent cancels dispatch" on public.dispatches for update
  using (parent_id = auth.uid() and status = 'broadcasting') with check (parent_id = auth.uid() and status = 'cancelled');
create policy "offered caregivers read dispatch" on public.dispatches for select using (public.is_offered_dispatch(id));
create policy "parent reads offers" on public.dispatch_offers for select using (public.is_dispatch_parent(dispatch_id));
create policy "caregiver reads own offers" on public.dispatch_offers for select using (caregiver_id = auth.uid());
create policy "caregiver declines offer" on public.dispatch_offers for update
  using (caregiver_id = auth.uid() and status = 'pending') with check (caregiver_id = auth.uid() and status = 'declined');

-- messaging
create policy "participants read conversations" on public.conversations for select
  using (parent_id = auth.uid() or caregiver_id = auth.uid());
create policy "parent starts conversation" on public.conversations for insert with check (parent_id = auth.uid());
create policy "participants read messages" on public.messages for select using (public.is_conversation_member(conversation_id));
create policy "participants send messages" on public.messages for insert with check (
  sender_id = auth.uid() and public.is_conversation_member(conversation_id));

-- enterprise
create policy "employer admins manage employees" on public.employees for all
  using (employer_id = public.my_employer()) with check (employer_id = public.my_employer());
create policy "employee reads own record" on public.employees for select using (profile_id = auth.uid());
create policy "employer admins manage dependents" on public.employee_dependents for all using (
  employee_id in (select id from public.employees where employer_id = public.my_employer()))
  with check (employee_id in (select id from public.employees where employer_id = public.my_employer()));
create policy "employer admins read vouchers" on public.vouchers for select using (employer_id = public.my_employer());
create policy "employer admins audit vouchers" on public.vouchers for update
  using (employer_id = public.my_employer()) with check (employer_id = public.my_employer());
create policy "employer admins manage invoices" on public.invoices for all
  using (employer_id = public.my_employer()) with check (employer_id = public.my_employer());

-- files
create policy "owner manages files" on public.files for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "public files readable" on public.files for select using (is_public);
create policy "booking parties read session files" on public.files for select using (
  booking_id is not null and public.is_booking_party(booking_id));
create policy "passport holders read child photos" on public.files for select using (
  child_id is not null and exists (select 1 from public.children c where c.id = child_id and public.has_passport_access(c.parent_id)));
create policy "conversation files" on public.files for select using (
  conversation_id is not null and exists (select 1 from public.conversations c where c.id = conversation_id
                                          and (c.parent_id = auth.uid() or c.caregiver_id = auth.uid())));
create policy "ops read credential docs" on public.files for select using (kind = 'credential_doc' and public.is_ops());

-- Functions callable by signed-in users
revoke execute on function public.send_tier_offers(uuid, smallint) from public, anon, authenticated;
grant execute on function public.start_dispatch(public.dispatch_scenario, timestamptz, timestamptz, text, integer, uuid[]) to authenticated;
grant execute on function public.advance_dispatch(uuid) to authenticated;
grant execute on function public.accept_dispatch_offer(uuid) to authenticated;
grant execute on function public.confirm_handoff(uuid, text) to authenticated;
-- Ops credential review
create or replace function public.review_credential(p_id uuid, p_status public.credential_status, p_note text, p_risk numeric)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_ops() then raise exception 'operations only'; end if;
  update public.credentials set status = p_status, review_note = p_note, risk_score = p_risk,
    reviewed_by = auth.uid(), reviewed_at = now() where id = p_id;
end $$;
grant execute on function public.review_credential(uuid, public.credential_status, text, numeric) to authenticated;

-- Employer onboarding: an employer admin without a company creates one.
create or replace function public.create_employer(p_name text, p_city text, p_business_number text, p_pool_cents bigint)
returns uuid language plpgsql security definer set search_path = public as $$
declare e_id uuid;
begin
  if public.my_role() is distinct from 'employer_admin' then raise exception 'employer admins only'; end if;
  if public.my_employer() is not null then raise exception 'you already manage an employer'; end if;
  perform public.trust_this_transaction();
  insert into public.employers (name, hq_city, business_number, pool_budget_cents)
  values (p_name, p_city, nullif(p_business_number, ''), greatest(p_pool_cents, 0))
  returning id into e_id;
  update public.profiles set employer_id = e_id where id = auth.uid();
  return e_id;
end $$;
grant execute on function public.create_employer(text, text, text, bigint) to authenticated;

-- Roster entries link to an existing parent account with the same email.
create or replace function public.link_employee_on_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.profile_id is null then
    select id into new.profile_id from public.profiles
    where role = 'parent' and lower(email) = lower(new.email) limit 1;
    if new.profile_id is not null and new.status = 'pending' then new.status := 'active'; end if;
  end if;
  return new;
end $$;
create trigger employees_link before insert on public.employees
  for each row execute function public.link_employee_on_insert();

-- Realtime for chat and the live session timeline
alter publication supabase_realtime add table public.messages, public.session_events, public.dispatches;

-- Email and phone are never readable through the API (own email comes from
-- the auth session; counterpart phones via contact_phone()).
revoke select on public.profiles from anon, authenticated;
grant select (id, role, full_name, avatar_url, neighbourhood, city, province, lat, lng, employer_id, created_at)
  on public.profiles to authenticated;
revoke update on public.profiles from anon, authenticated;
grant update (full_name, phone, avatar_url, neighbourhood, city, province, lat, lng) on public.profiles to authenticated;
