-- Who asked the homepage for a demo call or email, so that nobody can be
-- called or emailed over and over. Holds keyed hashes, never a number or an
-- address. Written only by website/api/demo.mjs with the server key.
create table if not exists public.website_demo_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  channel text not null check (channel in ('phone', 'email')),
  contact_hash text not null check (contact_hash ~ '^[0-9a-f]{64}$'),
  visitor_hash text not null check (visitor_hash ~ '^[0-9a-f]{64}$'),
  provider_id text check (length(provider_id) <= 200)
);
create index if not exists website_demo_requests_created_at on public.website_demo_requests (created_at);
create index if not exists website_demo_requests_contact on public.website_demo_requests (contact_hash, created_at);
alter table public.website_demo_requests enable row level security;
revoke all on public.website_demo_requests from public, anon, authenticated;
grant select, insert, update, delete on public.website_demo_requests to service_role;

-- Counts and claims in one step under a lock, so two requests at once cannot
-- both take the last place.
create or replace function public.claim_website_demo(
  p_channel text, p_contact text, p_visitor text,
  p_contact_day int, p_contact_month int, p_visitor_day int, p_channel_day int
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid;
  v_day timestamptz := now() - interval '24 hours';
begin
  perform pg_advisory_xact_lock(hashtextextended('website_demo', 0));
  if (select count(*) from public.website_demo_requests where contact_hash = p_contact and created_at > v_day) >= p_contact_day
    or (select count(*) from public.website_demo_requests where contact_hash = p_contact and created_at > now() - interval '30 days') >= p_contact_month then
    return jsonb_build_object('refused', 'contact');
  end if;
  if (select count(*) from public.website_demo_requests where visitor_hash = p_visitor and created_at > v_day) >= p_visitor_day then
    return jsonb_build_object('refused', 'visitor');
  end if;
  if (select count(*) from public.website_demo_requests where channel = p_channel and created_at > v_day) >= p_channel_day then
    return jsonb_build_object('refused', 'full');
  end if;
  insert into public.website_demo_requests (channel, contact_hash, visitor_hash)
  values (p_channel, p_contact, p_visitor) returning id into v_id;
  return jsonb_build_object('id', v_id);
end $$;
revoke all on function public.claim_website_demo(text, text, text, int, int, int, int) from public, anon, authenticated;
grant execute on function public.claim_website_demo(text, text, text, int, int, int, int) to service_role;
