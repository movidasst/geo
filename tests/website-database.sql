-- Pruebas con permisos del navegador, revertidas al terminar.
begin;
do $$
declare r public.integrantes; payload jsonb; result jsonb; bad text;
begin
 select * into r from public.integrantes
 where documento is not null and codigo_integrante is not null
 and telefono_e164 ~ '^[+][1-9][0-9]{6,14}$'
 and (pais_iso2 <> 'VE' or (nullif(estado,'') is not null and nullif(municipio,'') is not null))
 order by id limit 1;
 if r.id is null then raise exception 'Sin registro apto para prueba transaccional'; end if;
 payload:=to_jsonb(r)-'codigo_integrante';
 execute 'set local role anon';
 result:=public.actualizar_integrante_internacional(r.pais_iso2,r.documento,r.codigo_integrante,payload||'{"sitio_web":"https://example.com/portafolio?a=1&b=2"}'::jsonb);
 if result->>'sitio_web'<>'https://example.com/portafolio?a=1&b=2' then raise exception 'Fallo guardado';end if;
 if public.acceso_integrante_internacional(r.pais_iso2,r.documento,r.codigo_integrante)->>'sitio_web'<>'https://example.com/portafolio?a=1&b=2' then raise exception 'Fallo recuperacion';end if;
 if not exists(select 1 from public.directorio_internacional_v1() d where d->>'sitio_web'='https://example.com/portafolio?a=1&b=2') then raise exception 'Fallo perfil publico';end if;
 result:=public.actualizar_integrante_internacional(r.pais_iso2,r.documento,r.codigo_integrante,payload-'sitio_web');
 if result->>'sitio_web'<>'https://example.com/portafolio?a=1&b=2' then raise exception 'Cliente anterior borra web';end if;
 foreach bad in array array['javascript:alert(1)','https://user:pass@example.com','https://example.com/a b','https://example.com/" onclick="x','https://example.com/'||repeat('a',500)] loop
  begin
   perform public.actualizar_integrante_internacional(r.pais_iso2,r.documento,r.codigo_integrante,payload||jsonb_build_object('sitio_web',bad));
   raise exception 'Acepto URL invalida';
  exception when invalid_parameter_value then null;end;
 end loop;
 result:=public.actualizar_integrante_internacional(r.pais_iso2,r.documento,'CODIGO_INVALIDO_DE_PRUEBA',payload||'{"sitio_web":"https://example.org/"}'::jsonb);
 if result is not null then raise exception 'Acepto codigo incorrecto';end if;
 result:=public.actualizar_integrante_internacional(r.pais_iso2,r.documento,r.codigo_integrante,payload||'{"sitio_web":""}'::jsonb);
 if result->>'sitio_web' is not null then raise exception 'Fallo borrado vacio';end if;
 result:=public.actualizar_integrante_internacional(r.pais_iso2,r.documento,r.codigo_integrante,payload||'{"sitio_web":null}'::jsonb);
 if result->>'sitio_web' is not null then raise exception 'Fallo borrado null';end if;
 execute 'reset role';
end $$;
rollback;
select 'OK: guardar, recuperar, publicar, conservar clientes anteriores, borrar y rechazar enlaces invalidos; cambios revertidos.' as resultado;
