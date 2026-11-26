alter table public.integrantes add column sitio_web text;
alter table public.integrantes add constraint integrantes_sitio_web_valido check(sitio_web is null or (char_length(sitio_web)<=500 and sitio_web ~* '^https?://([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(:[0-9]{1,5})?([/?#][^[:space:][:cntrl:]<>"\\]*)?$'));
comment on column public.integrantes.sitio_web is 'Sitio web opcional publicado por el integrante en su perfil profesional.';

CREATE OR REPLACE FUNCTION public.actualizar_integrante_internacional(p_pais_iso2 text, p_documento text, p_codigo text, p_datos jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.integrantes; v_nuevo_pais text; v_sitio_web text;
begin
  if p_datos ? 'sitio_web' then
    if jsonb_typeof(p_datos->'sitio_web') not in ('string','null') then
      raise exception 'El sitio web debe ser un enlace válido.' using errcode='22023';
    end if;
    v_sitio_web := nullif(btrim(p_datos->>'sitio_web'),'');
    if v_sitio_web is not null and (char_length(v_sitio_web)>500 or v_sitio_web !~* '^https?://([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(:[0-9]{1,5})?([/?#][^[:space:][:cntrl:]<>"\\]*)?$') then
      raise exception 'Ingresa un sitio web válido con http:// o https://.' using errcode='22023';
    end if;
  end if;
  v_nuevo_pais := upper(coalesce(nullif(trim(p_datos->>'pais_iso2'), ''), p_pais_iso2));
  if coalesce(p_datos->>'telefono_e164', '') !~ '^[+][1-9][0-9]{6,14}$' then
    raise exception 'El número de WhatsApp debe ser internacional y válido';
  end if;
  if v_nuevo_pais = 'VE' and (nullif(trim(p_datos->>'estado'), '') is null or nullif(trim(p_datos->>'municipio'), '') is null) then
    raise exception 'Estado y municipio son obligatorios para Venezuela';
  end if;
  update public.integrantes i set
    edad = coalesce((p_datos->>'edad')::int, i.edad), pais_iso2 = v_nuevo_pais,
    pais_nombre = coalesce(nullif(trim(p_datos->>'pais_nombre'), ''), i.pais_nombre),
    estado = nullif(trim(p_datos->>'estado'), ''), municipio = nullif(trim(p_datos->>'municipio'), ''),
    laboral = coalesce(nullif(p_datos->>'laboral',''), i.laboral), correo = coalesce(nullif(lower(trim(p_datos->>'correo')),''), i.correo),
    wasap = coalesce(nullif(regexp_replace(coalesce(p_datos->>'wasap',''), '\D','','g'),''), i.wasap::text),
    telefono_e164 = coalesce(nullif(trim(p_datos->>'telefono_e164'),''), i.telefono_e164),
    telefono_pais_iso2 = coalesce(nullif(upper(trim(p_datos->>'telefono_pais_iso2')),''), i.telefono_pais_iso2),
    mostrar_wasap = coalesce((p_datos->>'mostrar_wasap')::boolean, i.mostrar_wasap),
    whatsapp_username = nullif(trim(p_datos->>'whatsapp_username'),''),
    mostrar_whatsapp_username = coalesce((p_datos->>'mostrar_whatsapp_username')::boolean, i.mostrar_whatsapp_username),
    sitio_web = case when p_datos ? 'sitio_web' then v_sitio_web else i.sitio_web end,
    linkedin = nullif(trim(p_datos->>'linkedin'),''), grado = coalesce(nullif(p_datos->>'grado',''),i.grado),
    carrera = coalesce(nullif(p_datos->>'carrera',''),i.carrera), postgrado = nullif(p_datos->>'postgrado',''), doctorado = nullif(p_datos->>'doctorado','')
  where i.pais_iso2 = upper(trim(p_pais_iso2)) and upper(trim(i.documento)) = upper(trim(p_documento))
    and upper(i.codigo_integrante) = upper(trim(p_codigo)) returning * into r;
  if not found then return null; end if;
  return to_jsonb(r) - 'codigo_integrante';
end $function$
;

CREATE OR REPLACE FUNCTION public.directorio_internacional_v1()
 RETURNS SETOF jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
 'servicios_profesionales',directory_services_api.public_data(i.id)
 ) from public.integrantes i;
$function$
;

notify pgrst,'reload schema';
