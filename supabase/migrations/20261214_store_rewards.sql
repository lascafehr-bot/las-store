-- LAS rewards: sign-in codes, the points balance and redeeming. Safe to run more than once.
-- Only the store's backend (service role) can read or call anything here.

create table if not exists public.store_otp (
  phone text primary key,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0
);
create table if not exists public.store_otp_sends (
  phone text not null,
  sent_at timestamptz not null default now()
);
create index if not exists store_otp_sends_at_idx on public.store_otp_sends (sent_at);

create table if not exists public.store_redemptions (
  order_number text primary key,
  phone_key text not null,
  points integer not null check (points > 0),
  created_at timestamptz not null default now()
);
create index if not exists store_redemptions_phone_idx on public.store_redemptions (phone_key);

-- Staff corrections, e.g. after a refund: add a row with a negative number (or a positive one to give points).
create table if not exists public.store_point_adjustments (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  points integer not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

alter table public.store_otp enable row level security;
alter table public.store_otp_sends enable row level security;
alter table public.store_redemptions enable row level security;
alter table public.store_point_adjustments enable row level security;
grant select, insert, update, delete on public.store_otp, public.store_otp_sends, public.store_redemptions, public.store_point_adjustments to service_role;

-- A mobile number however it was typed (05…, +966 5…, Arabic digits) -> its last 9 digits.
create or replace function public.store_phone_key(p text)
returns text language sql immutable as $$
  select right(regexp_replace(translate(coalesce(p, ''), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'), '[^0-9]', '', 'g'), 9)
$$;

-- Earned: 1 point per riyal of products on paid orders (no delivery fee, no test, sandbox or cancelled orders).
-- Spent: redemptions of paid orders, and of orders still being paid for up to an hour.
create or replace function public.store_points_balance(p_phone text)
returns integer language sql stable security definer set search_path = public as $$
  with k as (select public.store_phone_key(p_phone) as key),
  earned as (
    select coalesce(floor(sum(i.subtotal)), 0)::integer as n
    from public.customers c
    join public.orders o on o.customer_id = c.id
    join public.order_items i on i.order_id = o.id
    where public.store_phone_key(c.phone) = (select key from k)
      and o.payment_status = 'paid'
      and coalesce(o.order_status, '') <> 'cancelled'
      and coalesce(o.payment_gateway, '') not ilike '%sandbox%'
      and i.product_name not like 'رسوم التوصيل%'
      and not exists (select 1 from public.order_items t where t.order_id = o.id and t.product_name like 'طلب تجريبي%')
  ),
  spent as (
    select coalesce(sum(r.points), 0)::integer as n
    from public.store_redemptions r
    join public.orders o on o.order_number = r.order_number
    where r.phone_key = (select key from k)
      and coalesce(o.order_status, '') <> 'cancelled'
      and (o.payment_status in ('paid', 'review') or (o.payment_status = 'pending' and o.created_at > now() - interval '60 minutes'))
  ),
  adjusted as (
    select coalesce(sum(a.points), 0)::integer as n
    from public.store_point_adjustments a
    where public.store_phone_key(a.phone) = (select key from k)
  )
  select greatest(0, (select n from earned) + (select n from adjusted) - (select n from spent))
$$;

-- Saves a new sign-in code. 'wait': asked again within a minute; 'limit': 5 a day for a number, 200 an hour in total.
create or replace function public.store_otp_start(p_phone text, p_hash text)
returns text language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('otp:' || p_phone));
  delete from public.store_otp_sends where sent_at < now() - interval '1 day';
  if exists (select 1 from public.store_otp_sends where phone = p_phone and sent_at > now() - interval '60 seconds') then
    return 'wait';
  end if;
  if (select count(*) from public.store_otp_sends where phone = p_phone) >= 5
     or (select count(*) from public.store_otp_sends where sent_at > now() - interval '1 hour') >= 200 then
    return 'limit';
  end if;
  insert into public.store_otp_sends (phone) values (p_phone);
  insert into public.store_otp (phone, code_hash, expires_at, attempts)
  values (p_phone, p_hash, now() + interval '5 minutes', 0)
  on conflict (phone) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0;
  return 'ok';
end;
$$;

-- True once for the right code, within 5 minutes and 5 tries.
create or replace function public.store_otp_check(p_phone text, p_hash text)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v public.store_otp;
begin
  update public.store_otp set attempts = attempts + 1 where phone = p_phone returning * into v;
  if not found or v.expires_at < now() or v.attempts > 5 or v.code_hash <> p_hash then
    return false;
  end if;
  delete from public.store_otp where phone = p_phone;
  return true;
end;
$$;

-- Takes points for an order, one redemption at a time for a number, so the same points are never spent twice.
create or replace function public.store_redeem_points(p_phone text, p_order_number text, p_points integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_key text := public.store_phone_key(p_phone);
begin
  perform pg_advisory_xact_lock(hashtext('points:' || v_key));
  if p_points <= 0 or public.store_points_balance(p_phone) < p_points then
    return false;
  end if;
  insert into public.store_redemptions (order_number, phone_key, points) values (p_order_number, v_key, p_points);
  return true;
end;
$$;

revoke all on function public.store_points_balance(text) from public, anon, authenticated;
revoke all on function public.store_otp_start(text, text) from public, anon, authenticated;
revoke all on function public.store_otp_check(text, text) from public, anon, authenticated;
revoke all on function public.store_redeem_points(text, text, integer) from public, anon, authenticated;
grant execute on function public.store_points_balance(text) to service_role;
grant execute on function public.store_otp_start(text, text) to service_role;
grant execute on function public.store_otp_check(text, text) to service_role;
grant execute on function public.store_redeem_points(text, text, integer) to service_role;
