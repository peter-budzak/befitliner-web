-- One apex and its www alias per trainer. Pending challenges do not reserve a domain.
create table public.trainer_domains (
  trainer_id uuid primary key references public.trainer_commerce_profiles(id) on delete cascade,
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
create unique index trainer_domains_claim on public.trainer_domains(hostname) where state <> 'pending';
alter table public.trainer_domains enable row level security;
revoke all on public.trainer_domains from public, anon, authenticated;
grant select,insert,update,delete on public.trainer_domains to service_role;

create table public.trainer_site_settings (
 trainer_id uuid primary key references public.trainer_commerce_profiles(id) on delete cascade,
 revision integer not null default 1,
 content jsonb not null check(jsonb_typeof(content)='object' and octet_length(content::text)<=65536),
 updated_at timestamptz not null default now()
);
alter table public.trainer_site_settings enable row level security;
revoke all on public.trainer_site_settings from public,anon,authenticated;
grant select,insert,update,delete on public.trainer_site_settings to service_role;

create function public.trainer_site_owner(p_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from public.trainer_commerce_profiles where id=p_id and owner_id=auth.uid())
$$;
create function public.my_trainer_sites() returns table(id uuid,slug text,display_name text,revision integer,content jsonb)
language sql stable security definer set search_path='' as $$
 select t.id,t.slug::text,t.display_name::text,coalesce(s.revision,0),coalesce(s.content,'{}'::jsonb)
 from public.trainer_commerce_profiles t left join public.trainer_site_settings s on s.trainer_id=t.id
 where t.owner_id=auth.uid()
$$;
create function public.save_trainer_site(p_id uuid,p_revision integer,p_content jsonb) returns integer
language plpgsql security definer set search_path='' as $$
declare result integer;
begin
 if not public.trainer_site_owner(p_id) then raise insufficient_privilege; end if;
 if p_revision=0 then
  insert into public.trainer_site_settings(trainer_id,content) values (p_id,p_content)
    on conflict do nothing returning revision into result;
 else
  update public.trainer_site_settings set content=p_content,revision=revision+1,updated_at=now()
    where trainer_id=p_id and revision=p_revision returning revision into result;
 end if;
 if result is null then raise exception 'revision_conflict'; end if;
 return result;
end $$;
revoke all on function public.trainer_site_owner(uuid),public.my_trainer_sites(),public.save_trainer_site(uuid,integer,jsonb) from public,anon;
grant execute on function public.trainer_site_owner(uuid),public.my_trainer_sites(),public.save_trainer_site(uuid,integer,jsonb) to authenticated;

-- Include no ownership, billing or DNS verification data in the public result.
create function public.public_trainer_site(p_key text) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('slug',t.slug,'id',t.id,'hostname',d.hostname,'content',s.content,
   'native',not exists(select from public.gyms g where g.slug=t.slug))
 from public.trainer_commerce_profiles t
 left join public.trainer_site_settings s on s.trainer_id=t.id
 left join public.trainer_domains d on d.trainer_id=t.id and d.state='active'
 where (t.slug=p_key or d.hostname=p_key)
 and (t.published or coalesce((to_jsonb(t)->>'calendar_public')::boolean,false))
 limit 1
$$;
revoke all on function public.public_trainer_site(text) from public;
grant execute on function public.public_trainer_site(text) to anon,authenticated,service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('trainer-site','trainer-site',true,2097152,array['image/jpeg','image/png','image/webp']);
create policy trainer_site_insert on storage.objects for insert to authenticated
 with check(bucket_id='trainer-site' and case when name ~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}/[0-9]{10,20}\.(jpg|png|webp)$'
 then public.trainer_site_owner(split_part(name,'/',1)::uuid) else false end);
create policy trainer_site_manage on storage.objects for select to authenticated
 using(bucket_id='trainer-site' and owner_id=auth.uid()::text);
create policy trainer_site_remove on storage.objects for delete to authenticated
 using(bucket_id='trainer-site' and owner_id=auth.uid()::text);
