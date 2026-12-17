-- One apex and its www alias per gym. Pending challenges do not reserve a domain.
create table public.gym_domains (
  gym_id uuid primary key references public.gyms(id) on delete cascade,
  hostname text not null check (length(hostname) <= 249 and
    hostname ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$'
    and hostname !~ '(^www\.|(^|\.)(befitliner\.com|vercel\.app|vercel\.com|supabase\.co)$)'),
  challenge uuid not null default gen_random_uuid(),
  state text not null default 'pending' check(state in ('pending','verified','active','removing')),
  attached text[] not null default '{}',
  locked_until timestamptz,
  checked_at timestamptz,
  check (state <> 'active' or (attached @> array[hostname,'www.'||hostname] and checked_at is not null))
);
create unique index gym_domains_claim on public.gym_domains(hostname) where state <> 'pending';
alter table public.gym_domains enable row level security;
revoke all on public.gym_domains from public, anon, authenticated;
grant select,insert,update,delete on public.gym_domains to service_role;

-- Expose only live public names. Never expose the ownership record or challenge.
create function public.gym_domain_route(p_key text)
returns table(hostname text, slug text)
language sql stable security definer set search_path = '' as $$
  select d.hostname,g.slug from public.gym_domains d join public.gyms g on g.id=d.gym_id
    where d.state='active' and d.hostname=p_key and g.slug is not null
  union all
  select d.hostname,g.slug from public.gyms g join public.gym_domains d on g.id=d.gym_id
    where d.state='active' and g.slug=p_key and position('.' in p_key)=0
  limit 1
$$;
revoke all on function public.gym_domain_route(text) from public;
grant execute on function public.gym_domain_route(text) to anon, authenticated, service_role;
