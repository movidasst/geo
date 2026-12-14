
alter table public.integrantes disable trigger integrantes_profile_slug_v1;
with ranked as (
 select id,split_part(profile_slug,'--',1) as base,row_number() over(partition by split_part(profile_slug,'--',1) order by case when profile_slug not like '%--%' then 0 else 1 end,id) as n
 from public.integrantes
)
update public.integrantes i set profile_slug=r.base||'--'||r.n::text from ranked r where r.id=i.id and r.n>1;
alter table public.integrantes enable trigger integrantes_profile_slug_v1;
create or replace function private.assign_profile_slug_v1()
returns trigger language plpgsql security definer set search_path='' as $$
declare b text; candidate text; n integer:=1;
begin
 if tg_op='UPDATE' then new.profile_slug:=old.profile_slug;return new;end if;
 b:=private.profile_slug_base_v1(new.nombres,new.apellidos);
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('profile_slug:'||b,0));
 candidate:=b;
 while exists(select 1 from public.integrantes i where i.profile_slug=candidate) loop
  n:=n+1;candidate:=b||'--'||n::text;
 end loop;
 new.profile_slug:=candidate;
 return new;
end;
$$;