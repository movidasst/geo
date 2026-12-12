-- Draft: apply only after testing on a non-production environment.
begin;
create schema if not exists directory_cv_private;
revoke all on schema directory_cv_private from public, anon, authenticated;
create table directory_cv_private.cv (
  member_id bigint primary key references public.integrantes(id) on delete cascade,
  source text check(source in ('pdf','link')),
  drive_id text check(drive_id ~ '^[A-Za-z0-9_-]{10,200}$'),
  external_url text check(length(external_url)<=1500),
  published boolean not null default false,
  consent_at timestamptz,
  updated_at timestamptz not null default now(),
  public_token uuid not null default gen_random_uuid() unique,
  version bigint not null default 0,
  attempt_window timestamptz not null default now(),
  attempts integer not null default 0,
  change_window timestamptz not null default now(),
  changes integer not null default 0,
  lease uuid,
  lease_at timestamptz,
  check ((source is null and drive_id is null and external_url is null and not published)
    or (source='pdf' and drive_id is not null and external_url is null)
    or (source='link' and drive_id is null and external_url is not null)),
  check (not published or consent_at is not null)
);
alter table directory_cv_private.cv enable row level security;
revoke all on directory_cv_private.cv from public, anon, authenticated;
grant usage on schema directory_cv_private to service_role;
grant select,insert,update,delete on directory_cv_private.cv to service_role;
-- Keep retired file IDs for administrator cleanup if Drive is temporarily unavailable.
create table directory_cv_private.retired_files(
  drive_id text primary key check(drive_id ~ '^[A-Za-z0-9_-]{10,200}$'),
  retired_at timestamptz not null default now()
);
alter table directory_cv_private.retired_files enable row level security;
revoke all on directory_cv_private.retired_files from public, anon, authenticated;
grant select,insert,update,delete on directory_cv_private.retired_files to service_role;

create function public.directory_cv_claim_v1(p_country text,p_document text,p_code text,p_action text,p_version bigint default null)
returns jsonb language plpgsql set search_path='' as $$
declare m public.integrantes%rowtype; c directory_cv_private.cv%rowtype; t uuid;
begin
  select * into m from public.integrantes i where i.pais_iso2=upper(trim(p_country))
    and upper(trim(i.documento))=upper(trim(p_document)) limit 1 for update;
  if not found then return jsonb_build_object('state','denied'); end if;
  insert into directory_cv_private.cv(member_id) values(m.id) on conflict do nothing;
  select * into c from directory_cv_private.cv where member_id=m.id for update;
  if c.attempt_window<now()-interval '15 minutes' then
    update directory_cv_private.cv set attempts=0,attempt_window=now() where member_id=m.id returning * into c;
  end if;
  if c.attempts>=8 then return jsonb_build_object('state','denied'); end if;
  if upper(coalesce(m.codigo_integrante,''))<>upper(trim(coalesce(p_code,''))) then
    update directory_cv_private.cv set attempts=attempts+1 where member_id=m.id;
    return jsonb_build_object('state','denied');
  end if;
  if p_action='read' then
    return jsonb_build_object('state','ok','source',c.source,'external_url',c.external_url,'published',c.published,'updated_at',c.updated_at,'version',c.version);
  end if;
  if p_action not in ('save','hide','delete','show') or p_version is distinct from c.version then
    return jsonb_build_object('state','stale'); end if;
  if c.lease is not null and c.lease_at>now()-interval '3 minutes' then return jsonb_build_object('state','busy'); end if;
  if c.change_window<now()-interval '1 hour' then
    update directory_cv_private.cv set changes=0,change_window=now() where member_id=m.id returning * into c;
  end if;
  if c.changes>=8 and p_action not in ('hide','delete') then return jsonb_build_object('state','limited'); end if;
  t:=gen_random_uuid();
  update directory_cv_private.cv set lease=t,lease_at=now(),attempts=0 where member_id=m.id;
  return jsonb_build_object('state','claimed','member_id',m.id,'lease',t,'source',c.source,'drive_id',c.drive_id,'external_url',c.external_url);
end $$;

create function public.directory_cv_finish_v1(p_member bigint,p_lease uuid,p_code text,p_source text,p_drive_id text,p_external_url text,p_published boolean)
returns jsonb language plpgsql set search_path='' as $$
declare c directory_cv_private.cv%rowtype; current_code text; retired text;
begin
  select codigo_integrante into current_code from public.integrantes where id=p_member for update;
  if not found or upper(coalesce(current_code,''))<>upper(trim(coalesce(p_code,''))) then return null; end if;
  select * into c from directory_cv_private.cv where member_id=p_member and lease=p_lease for update;
  if not found or c.lease_at<now()-interval '3 minutes' then return null; end if;
  if c.drive_id is not null and c.drive_id is distinct from p_drive_id then
    retired:=c.drive_id;
    insert into directory_cv_private.retired_files(drive_id) values(retired) on conflict do nothing;
  end if;
  update directory_cv_private.cv set source=p_source,drive_id=p_drive_id,external_url=p_external_url,
    published=coalesce(p_published,false),consent_at=case when p_published then now() else null end,
    updated_at=now(),public_token=gen_random_uuid(),version=version+1,changes=changes+1,lease=null,lease_at=null
    where member_id=p_member returning * into c;
  return jsonb_build_object('state','ok','source',c.source,'external_url',c.external_url,'published',c.published,'updated_at',c.updated_at,'version',c.version,'retired',retired);
end $$;

create function public.directory_cv_release_v1(p_member bigint,p_lease uuid)
returns void language sql set search_path='' as $$
 update directory_cv_private.cv set lease=null,lease_at=null where member_id=p_member and lease=p_lease;
$$;

create function public.directory_cv_retired_done_v1(p_drive_id text)
returns void language sql set search_path='' as $$
 delete from directory_cv_private.retired_files where drive_id=p_drive_id;
$$;

create function public.directory_cv_view_v1(p_token uuid)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('source',source,'drive_id',drive_id,'external_url',external_url)
 from directory_cv_private.cv where public_token=p_token and published and consent_at is not null;
$$;

revoke all on function public.directory_cv_claim_v1(text,text,text,text,bigint),
 public.directory_cv_finish_v1(bigint,uuid,text,text,text,text,boolean),
 public.directory_cv_release_v1(bigint,uuid),public.directory_cv_retired_done_v1(text),
 public.directory_cv_view_v1(uuid) from public,anon,authenticated;
grant execute on function public.directory_cv_claim_v1(text,text,text,text,bigint),
 public.directory_cv_finish_v1(bigint,uuid,text,text,text,text,boolean),
 public.directory_cv_release_v1(bigint,uuid),public.directory_cv_retired_done_v1(text),
 public.directory_cv_view_v1(uuid) to service_role;

-- Public metadata, no Drive IDs, personal documents or unpublished URLs.
create or replace function public.directorio_internacional_v1()
 returns setof jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'nombres',i.nombres,'apellidos',i.apellidos,'edad',i.edad,'genero',i.genero,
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
commit;