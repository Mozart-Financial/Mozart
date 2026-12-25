-- Everyone who asked the homepage for a demo call or email, once per number or
-- address, for the team to follow up. The form's small print and the privacy
-- page say it is kept. Written only by website/api/demo.mjs with the server key.
-- Someone who asks not to hear from us gets do_not_contact, which a later visit
-- never clears.
create table if not exists public.website_leads (
  id uuid primary key default gen_random_uuid(),
  channel text not null check (channel in ('phone', 'email')),
  contact text not null check (length(contact) <= 254),
  first_asked_at timestamptz not null default now(),
  last_asked_at timestamptz not null default now(),
  times_asked int not null default 1,
  do_not_contact boolean not null default false,
  unique (channel, contact)
);
alter table public.website_leads enable row level security;
revoke all on public.website_leads from public, anon, authenticated;
grant select, insert, update, delete on public.website_leads to service_role;

create or replace function public.log_website_lead(p_channel text, p_contact text)
returns void language sql security invoker set search_path = '' as $$
  insert into public.website_leads as l (channel, contact) values (p_channel, p_contact)
  on conflict (channel, contact) do update set last_asked_at = now(), times_asked = l.times_asked + 1;
$$;
revoke all on function public.log_website_lead(text, text) from public, anon, authenticated;
grant execute on function public.log_website_lead(text, text) to service_role;
