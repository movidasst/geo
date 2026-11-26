-- Catálogo común; los borradores y preferencias no tienen lectura pública directa.
create schema if not exists directory_services_api;
revoke all on schema directory_services_api from public;
grant usage on schema directory_services_api to anon, authenticated;

create table public.sst_servicios_catalogo (
 codigo text primary key,
 nombre text not null,
 descripcion text not null,
 orden integer not null,
 activo boolean not null default true
);
alter table public.sst_servicios_catalogo enable row level security;
revoke all on public.sst_servicios_catalogo from public, anon, authenticated;
grant select on public.sst_servicios_catalogo to anon, authenticated;
create policy "Servicios activos de consulta publica" on public.sst_servicios_catalogo for select to anon, authenticated using (activo);

insert into public.sst_servicios_catalogo(codigo,nombre,descripcion,orden) values
 ('capacitacion','Capacitación en SST','Cursos, talleres, charlas y formación práctica.',1),
 ('asesoria_tecnica','Asesoría técnica en SST','Consultas, diagnósticos y acompañamiento preventivo.',2),
 ('gestion_sst','Gestión de SST','Implementación, coordinación y seguimiento de la gestión preventiva.',3),
 ('psst','Programas de Seguridad y Salud en el Trabajo','Elaboración, actualización y seguimiento de PSST.',4),
 ('evaluacion_riesgos','Evaluación de riesgos laborales','Identificación de peligros, evaluación de riesgos y definición de controles.',5),
 ('higiene_ocupacional','Higiene ocupacional','Evaluación y medición de exposición a ruido, sustancias químicas, calor y otros agentes.',6),
 ('ergonomia','Ergonomía','Evaluación de puestos, manipulación de cargas y adaptación del trabajo.',7),
 ('psicosociales','Factores psicosociales','Evaluación e intervención sobre factores de riesgo psicosocial en el trabajo.',8),
 ('medicina_ocupacional','Asesoría médica ocupacional','Consultoría médica, evaluaciones de salud y vigilancia de la salud ocupacional.',9),
 ('investigacion_accidentes','Investigación de accidentes','Investigación de sucesos, análisis causal y recomendaciones preventivas.',10),
 ('emergencias','Emergencias y protección contra incendios','Planes de emergencia, evacuación, simulacros y organización de brigadas.',11),
 ('auditorias','Auditorías de SST','Auditorías internas, revisión de cumplimiento y evaluación de sistemas de gestión.',12),
 ('contratistas','Gestión de SST de contratistas','Evaluación, coordinación y seguimiento de empresas contratistas.',13),
 ('proteccion_radiologica','Protección radiológica','Asesoría, evaluación y acompañamiento en seguridad y protección radiológica.',14);

create table public.sst_servicios_perfiles (
 integrante_id bigint primary key references public.integrantes(id) on delete cascade,
 estado text not null check(estado in ('ofrece','no_ofrece')),
 descripcion text not null default '' check(char_length(descripcion)<=250),
 modalidad text check(modalidad in ('presencial','virtual','ambas')),
 zona_atencion text not null default '' check(char_length(zona_atencion)<=160),
 publicar boolean not null default false,
 version bigint not null default 1 check(version>0),
 actualizado_at timestamptz not null default now(),
 check(estado='ofrece' or (publicar=false and modalidad is null))
);
alter table public.sst_servicios_perfiles enable row level security;
revoke all on public.sst_servicios_perfiles from public, anon, authenticated;

create table public.sst_integrante_servicios (
 integrante_id bigint not null references public.sst_servicios_perfiles(integrante_id) on delete cascade,
 servicio_codigo text not null references public.sst_servicios_catalogo(codigo),
 primary key(integrante_id,servicio_codigo)
);
create index sst_integrante_servicios_por_servicio on public.sst_integrante_servicios(servicio_codigo,integrante_id);
alter table public.sst_integrante_servicios enable row level security;
revoke all on public.sst_integrante_servicios from public, anon, authenticated;

-- Sólo lo llama el RPC de directorio existente, con sus privilegios actuales.
create function directory_services_api.public_data(p_id bigint) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('categorias', coalesce((
   select jsonb_agg(jsonb_build_object('codigo',c.codigo,'nombre',c.nombre) order by c.orden)
   from public.sst_integrante_servicios s join public.sst_servicios_catalogo c on c.codigo=s.servicio_codigo
   where s.integrante_id=p_id and c.activo
 ),'[]'::jsonb),'descripcion',p.descripcion,'modalidad',p.modalidad,'zona_atencion',p.zona_atencion)
 from public.sst_servicios_perfiles p where p.integrante_id=p_id and p.estado='ofrece' and p.publicar;
$$;
revoke all on function directory_services_api.public_data(bigint) from public,anon,authenticated;

create function directory_services_api.own_data(p_id bigint) returns jsonb
language sql stable security invoker set search_path='' as $$
 select coalesce((select jsonb_build_object('estado',p.estado,'descripcion',p.descripcion,'modalidad',p.modalidad,
 'zona_atencion',p.zona_atencion,'publicar',p.publicar,'version',p.version,
 'servicios',coalesce((select jsonb_agg(s.servicio_codigo order by c.orden) from public.sst_integrante_servicios s
 join public.sst_servicios_catalogo c on c.codigo=s.servicio_codigo where s.integrante_id=p_id),'[]'::jsonb))
 from public.sst_servicios_perfiles p where p.integrante_id=p_id),
 jsonb_build_object('estado','pendiente','descripcion','','modalidad',null,'zona_atencion','','publicar',false,'version',0,'servicios','[]'::jsonb));
$$;
revoke all on function directory_services_api.own_data(bigint) from public,anon,authenticated;

-- GEO usa documento + código, no una sesión de Supabase Auth. La identidad se
-- comprueba dentro de cada operación y nunca se acepta un integrante_id del cliente.
create function directory_services_api.read_own(p_pais_iso2 text,p_documento text,p_codigo text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_id bigint;
begin
 select i.id into v_id from public.integrantes i
 where i.pais_iso2=upper(btrim(p_pais_iso2)) and upper(btrim(i.documento))=upper(btrim(p_documento))
 and upper(i.codigo_integrante)=upper(btrim(p_codigo)) limit 1;
 if v_id is null then raise exception 'La identificación o el código no coinciden. Ingresa nuevamente.' using errcode='28000'; end if;
 return directory_services_api.own_data(v_id);
end $$;
revoke all on function directory_services_api.read_own(text,text,text) from public;
grant execute on function directory_services_api.read_own(text,text,text) to anon,authenticated;

create function directory_services_api.save_own(p_pais_iso2 text,p_documento text,p_codigo text,p_datos jsonb,p_version bigint) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_id bigint; v_version bigint; v_estado text; v_codes text[]; v_code text; v_publicar boolean;
 v_descripcion text; v_zona text; v_modalidad text;
begin
 select i.id into v_id from public.integrantes i
 where i.pais_iso2=upper(btrim(p_pais_iso2)) and upper(btrim(i.documento))=upper(btrim(p_documento))
 and upper(i.codigo_integrante)=upper(btrim(p_codigo)) limit 1 for update;
 if v_id is null then raise exception 'La identificación o el código no coinciden. Ingresa nuevamente.' using errcode='28000'; end if;
 if jsonb_typeof(p_datos) is distinct from 'object' then raise exception 'Datos de servicios no válidos.' using errcode='22023'; end if;
 for v_code in select jsonb_object_keys(p_datos) loop
   if v_code <> all(array['estado','servicios','descripcion','modalidad','zona_atencion','publicar']) then
     raise exception 'Campo de servicios no permitido.' using errcode='22023';
   end if;
 end loop;
 v_estado:=p_datos->>'estado';
 if v_estado is null or v_estado not in ('ofrece','no_ofrece') then raise exception 'Indica si ofreces servicios.' using errcode='22023'; end if;
 if jsonb_typeof(p_datos->'servicios') is distinct from 'array' or jsonb_typeof(p_datos->'publicar') is distinct from 'boolean' then
   raise exception 'Selección de servicios no válida.' using errcode='22023';
 end if;
 if exists(select 1 from jsonb_array_elements(p_datos->'servicios') x where jsonb_typeof(x) <> 'string') then
   raise exception 'Selección de servicios no válida.' using errcode='22023';
 end if;
 select coalesce(array_agg(distinct value),'{}'::text[]) into v_codes from jsonb_array_elements_text(p_datos->'servicios');
 if cardinality(v_codes)>(select count(*) from public.sst_servicios_catalogo where activo) or exists(select 1 from unnest(v_codes) code where not exists(select 1 from public.sst_servicios_catalogo c where c.codigo=code and c.activo)) then
   raise exception 'Selecciona servicios del catálogo vigente.' using errcode='22023';
 end if;
 if v_estado='ofrece' and cardinality(v_codes)=0 then raise exception 'Selecciona al menos un servicio.' using errcode='22023'; end if;
 v_descripcion:=btrim(coalesce(p_datos->>'descripcion',''));
 v_zona:=btrim(coalesce(p_datos->>'zona_atencion',''));
 v_modalidad:=p_datos->>'modalidad';
 if char_length(v_descripcion)>250 or char_length(v_zona)>160 then raise exception 'La descripción admite 250 caracteres y la zona 160.' using errcode='22023'; end if;
 if v_estado='ofrece' and (v_modalidad is null or v_modalidad not in ('presencial','virtual','ambas')) then raise exception 'Selecciona la modalidad de atención.' using errcode='22023'; end if;
 v_publicar:=v_estado='ofrece' and (p_datos->>'publicar')::boolean;
 if v_estado='no_ofrece' then v_codes:='{}';v_descripcion:='';v_zona:='';v_modalidad:=null;end if;
 select p.version into v_version from public.sst_servicios_perfiles p where p.integrante_id=v_id;
 if coalesce(p_version,-1)<>coalesce(v_version,0) then raise exception 'Tus servicios cambiaron en otra pestaña. Vuelve a cargar tus datos.' using errcode='40001'; end if;
 insert into public.sst_servicios_perfiles(integrante_id,estado,descripcion,modalidad,zona_atencion,publicar)
 values(v_id,v_estado,v_descripcion,v_modalidad,v_zona,v_publicar)
 on conflict(integrante_id) do update set estado=excluded.estado,descripcion=excluded.descripcion,modalidad=excluded.modalidad,
 zona_atencion=excluded.zona_atencion,publicar=excluded.publicar,version=public.sst_servicios_perfiles.version+1,actualizado_at=now();
 delete from public.sst_integrante_servicios where integrante_id=v_id;
 insert into public.sst_integrante_servicios(integrante_id,servicio_codigo) select v_id,unnest(v_codes);
 return directory_services_api.own_data(v_id);
end $$;
revoke all on function directory_services_api.save_own(text,text,text,jsonb,bigint) from public;
grant execute on function directory_services_api.save_own(text,text,text,jsonb,bigint) to anon,authenticated;

-- Adaptadores públicos sin privilegios propios; el esquema interno no se expone
-- en la Data API. Las únicas operaciones otorgadas verifican la identidad.
create function public.catalogo_servicios_sst() returns table(codigo text,nombre text,descripcion text,orden integer)
language sql stable security invoker set search_path='' as $$
 select c.codigo,c.nombre,c.descripcion,c.orden from public.sst_servicios_catalogo c where c.activo order by c.orden;
$$;
revoke all on function public.catalogo_servicios_sst() from public;
grant execute on function public.catalogo_servicios_sst() to anon,authenticated;
create function public.mis_servicios_sst(p_pais_iso2 text,p_documento text,p_codigo text) returns jsonb
language sql security invoker set search_path='' as $$select directory_services_api.read_own(p_pais_iso2,p_documento,p_codigo);$$;
revoke all on function public.mis_servicios_sst(text,text,text) from public;
grant execute on function public.mis_servicios_sst(text,text,text) to anon,authenticated;
create function public.guardar_mis_servicios_sst(p_pais_iso2 text,p_documento text,p_codigo text,p_datos jsonb,p_version bigint) returns jsonb
language sql security invoker set search_path='' as $$select directory_services_api.save_own(p_pais_iso2,p_documento,p_codigo,p_datos,p_version);$$;
revoke all on function public.guardar_mis_servicios_sst(text,text,text,jsonb,bigint) from public;
grant execute on function public.guardar_mis_servicios_sst(text,text,text,jsonb,bigint) to anon,authenticated;

create or replace function public.directorio_internacional_v1() returns setof jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'nombres',i.nombres,'apellidos',i.apellidos,'edad',i.edad,'genero',i.genero,
 'pais_iso2',i.pais_iso2,'pais_nombre',i.pais_nombre,'estado',i.estado,'municipio',i.municipio,
 'grado',i.grado,'carrera',i.carrera,'postgrado',i.postgrado,'doctorado',i.doctorado,
 'laboral',i.laboral,'foto_url',i.foto_url,'linkedin',i.linkedin,'correo',i.correo,
 'wasap',case when coalesce(i.mostrar_wasap,false) then i.wasap else null end,
 'telefono_e164',case when coalesce(i.mostrar_wasap,false) then i.telefono_e164 else null end,
 'whatsapp_username',case when coalesce(i.mostrar_whatsapp_username,true) then i.whatsapp_username else null end,
 'mostrar_wasap',coalesce(i.mostrar_wasap,false),'mostrar_whatsapp_username',coalesce(i.mostrar_whatsapp_username,true),
 'insignias_competencias',private.desarrolla_insignias_integrante(i.id),
 'certificados_competencias',private.desarrolla_certificados_integrante(i.id),
 'servicios_profesionales',directory_services_api.public_data(i.id)
 ) from public.integrantes i;
$$;
notify pgrst,'reload schema';
