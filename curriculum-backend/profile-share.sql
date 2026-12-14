alter table public.integrantes add column profile_share_id uuid not null default gen_random_uuid();
create unique index integrantes_profile_share_id_key on public.integrantes(profile_share_id);
create or replace function public.directorio_internacional_v1()
 returns setof jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'profile_share_id',i.profile_share_id,'nombres',i.nombres,'apellidos',i.apellidos,'edad',i.edad,'genero',i.genero,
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
