-- Pruebas transaccionales: no crean integrantes ni dejan servicios publicados.
begin;
do $$
declare r public.integrantes; result jsonb; v bigint; payload jsonb;
begin
 select * into r from public.integrantes where documento is not null and codigo_integrante is not null order by id limit 1;
 if r.id is null then raise exception 'No hay integrante disponible para la prueba transaccional.'; end if;
 -- Se ejecutan los mismos adaptadores y permisos que utiliza el navegador.
 execute 'set local role anon';
 if (select count(*) from public.catalogo_servicios_sst())<>14 then raise exception 'Catalogo incompleto';end if;
 result:=public.mis_servicios_sst(r.pais_iso2,r.documento,r.codigo_integrante);
 v:=(result->>'version')::bigint;
 payload:='{"estado":"ofrece","servicios":["capacitacion","ergonomia"],"descripcion":"Prueba transaccional","modalidad":"ambas","zona_atencion":"Zona de prueba","publicar":false}'::jsonb;
 result:=public.guardar_mis_servicios_sst(r.pais_iso2,r.documento,r.codigo_integrante,payload,v);
 if result->'servicios'<>'["capacitacion","ergonomia"]'::jsonb or (result->>'publicar')::boolean then raise exception 'Fallo al guardar borrador';end if;
 if (public.mis_servicios_sst(r.pais_iso2,r.documento,r.codigo_integrante)->>'descripcion')<>'Prueba transaccional' then raise exception 'Fallo de recuperacion';end if;
 begin
   perform public.guardar_mis_servicios_sst(r.pais_iso2,r.documento,r.codigo_integrante,payload,v);
   raise exception 'Acepto version obsoleta';
 exception when serialization_failure then null;end;
 v:=(result->>'version')::bigint;
 payload:=payload||'{"publicar":true}'::jsonb;
 result:=public.guardar_mis_servicios_sst(r.pais_iso2,r.documento,r.codigo_integrante,payload,v);
 begin
   perform public.mis_servicios_sst(r.pais_iso2,r.documento,'CODIGO_INVALIDO_DE_PRUEBA');
   raise exception 'Acepto codigo incorrecto';
 exception when invalid_authorization_specification then null;end;
 begin
   perform public.guardar_mis_servicios_sst(r.pais_iso2,r.documento,r.codigo_integrante,payload||'{"servicios":["inventado"]}'::jsonb,(result->>'version')::bigint);
   raise exception 'Acepto servicio inexistente';
 exception when invalid_parameter_value then null;end;
 begin
   perform public.guardar_mis_servicios_sst(r.pais_iso2,r.documento,r.codigo_integrante,payload||jsonb_build_object('descripcion',repeat('x',251)),(result->>'version')::bigint);
   raise exception 'Acepto descripcion larga';
 exception when invalid_parameter_value then null;end;
 begin
   perform public.guardar_mis_servicios_sst(r.pais_iso2,r.documento,r.codigo_integrante,payload||jsonb_build_object('integrante_id',r.id),(result->>'version')::bigint);
   raise exception 'Acepto cambiar propietario';
 exception when invalid_parameter_value then null;end;
 begin
   perform 1 from public.sst_servicios_perfiles;
   raise exception 'Borradores accesibles directamente';
 exception when insufficient_privilege then null;end;
 begin
   perform 1 from public.sst_integrante_servicios;
   raise exception 'Servicios privados accesibles directamente';
 exception when insufficient_privilege then null;end;
 execute 'reset role';
 if directory_services_api.public_data(r.id)->>'descripcion'<>'Prueba transaccional' then raise exception 'Fallo de publicacion';end if;
 execute 'set local role anon';
 result:=public.guardar_mis_servicios_sst(r.pais_iso2,r.documento,r.codigo_integrante,payload||'{"publicar":false}'::jsonb,(result->>'version')::bigint);
 execute 'reset role';
 if directory_services_api.public_data(r.id) is not null then raise exception 'Borrador publicado';end if;
 execute 'set local role anon';
 result:=public.guardar_mis_servicios_sst(r.pais_iso2,r.documento,r.codigo_integrante,'{"estado":"no_ofrece","servicios":[],"publicar":false}'::jsonb,(result->>'version')::bigint);
 if result->>'estado'<>'no_ofrece' or result->'servicios'<>'[]'::jsonb then raise exception 'Fallo al retirar servicios';end if;
 execute 'reset role';
 if directory_services_api.public_data(r.id) is not null then raise exception 'Servicios retirados aun publicados';end if;
end $$;
rollback;
select 'OK: catalogo, guardar/recuperar, publicar/ocultar/retirar, permisos, codigo, validaciones y version; cambios revertidos.' as resultado;
