
alter table public.integrantes add column profile_slug text;
create function private.profile_slug_base_v1(p_names text,p_surnames text)
returns text language sql stable set search_path='' as $$
 select coalesce(nullif(trim(both '-' from left(regexp_replace(lower(extensions.unaccent(concat_ws(' ',p_names,p_surnames))), '[^a-z0-9]+','-','g'),100)),''),'profesional');
$$;
revoke all on function private.profile_slug_base_v1(text,text) from public,anon,authenticated;
with bases as (
 select id,private.profile_slug_base_v1(nombres,apellidos) as base,profile_share_id
 from public.integrantes
), ranked as (
 select *,row_number() over(partition by base order by id) as n from bases
)
update public.integrantes i set profile_slug=r.base||case when r.n=1 then '' else '--'||replace(r.profile_share_id::text,'-','') end
from ranked r where r.id=i.id;
alter table public.integrantes alter column profile_slug set not null;
alter table public.integrantes add constraint integrantes_profile_slug_format check(profile_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*(--[a-z0-9]+)?$' and length(profile_slug)<=134);
create unique index integrantes_profile_slug_key on public.integrantes(profile_slug);
create function private.assign_profile_slug_v1()
returns trigger language plpgsql security definer set search_path='' as $$
declare b text; candidate text;
begin
 if tg_op='UPDATE' then new.profile_slug:=old.profile_slug;return new;end if;
 b:=private.profile_slug_base_v1(new.nombres,new.apellidos);
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('profile_slug:'||b,0));
 candidate:=b;
 if exists(select 1 from public.integrantes i where i.profile_slug=candidate) then
  candidate:=b||'--'||replace(new.profile_share_id::text,'-','');
 end if;
 new.profile_slug:=candidate;
 return new;
end;
$$;
revoke all on function private.assign_profile_slug_v1() from public,anon,authenticated;
create trigger integrantes_profile_slug_v1 before insert or update of profile_slug on public.integrantes for each row execute function private.assign_profile_slug_v1();
create or replace function public.directorio_internacional_v1()
 returns setof jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'profile_share_id',i.profile_share_id,'profile_slug',i.profile_slug,'nombres',i.nombres,'apellidos',i.apellidos,'edad',i.edad,'genero',i.genero,
 'pais_iso2',i.pais_iso2,'pais_nombre',i.pais_nombre,'estado',i.estado,'municipio',i.municipio,
 'grado',i.grado,'carrera',i.carrera,'postgrado',i.postgrado,'doctorado',i.doctorado,
 'laboral',i.laboral,'foto_url',i.foto_url,'linkedin',i.linkedin,'sitio_web',i.sitio_web,'correo',i.correo,
 'wasap',case when coalesce(i.mostrar_wasap,false) then i.wasap else null end,
 'telefono_e164',case when coalesce(i.mostrar_wasap,false) then i.telefono_e164 else null end,
 'whatsapp_username',case when coalesce(i.mostrar_whatsapp_username,true) then i.whatsapp_username else null end,
 'mostrar_wasap',coalesce(i.mostrar_wasap,false),'mostrar_whatsapp_username',coalesce(i.mostrar_whatsapp_username,true),
 'insignias_competencias',private.desarrolla_insignias_integrante(i.id),
 'certificados_competencias',private.desarrolla_certificados_integrante(i.id),
 'servicios_profesionales',directory_services_api.public_data(i.id),
 'curriculum',case when c.published and c.consent_at is not null then
 jsonb_build_object('token',c.public_token,'source',c.source,'updated_at',c.updated_at) else null end
 ) from public.integrantes i left join directory_cv_private.cv c on c.member_id=i.id;
$$;
