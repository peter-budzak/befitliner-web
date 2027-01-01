create table public.machine_tracker_interest (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 email text not null unique check (char_length(email) between 3 and 254),
 gym_name text not null check (char_length(gym_name) between 2 and 160),
 country text not null check (char_length(country) between 2 and 80),
 machine_count integer not null check (machine_count between 1 and 2000),
 locale text not null check (locale in ('sk','en')),
 privacy_consent boolean not null check (privacy_consent),
 ip_hash text not null check (char_length(ip_hash)=64)
);
alter table public.machine_tracker_interest enable row level security;
revoke all on public.machine_tracker_interest from public, anon, authenticated;
grant select,insert,update on public.machine_tracker_interest to service_role;
create index machine_tracker_interest_ip_time_idx on public.machine_tracker_interest(ip_hash,created_at);
create function public.submit_machine_tracker_interest(p_email text,p_gym text,p_country text,p_count integer,p_locale text,p_ip_hash text)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(p_ip_hash,0));
  if (select count(*) from public.machine_tracker_interest where ip_hash=p_ip_hash and created_at > now()-interval '1 hour') >= 12 then
    raise exception 'rate_limited';
  end if;
  insert into public.machine_tracker_interest(email,gym_name,country,machine_count,locale,privacy_consent,ip_hash)
  values(lower(trim(p_email)),trim(p_gym),trim(p_country),p_count,p_locale,true,p_ip_hash)
  on conflict (email) do nothing;
end; $$;
revoke all on function public.submit_machine_tracker_interest(text,text,text,integer,text,text) from public,anon,authenticated;
grant execute on function public.submit_machine_tracker_interest(text,text,text,integer,text,text) to service_role;