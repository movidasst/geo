
alter table public.integrantes
 add column titulo_obtenido text check(char_length(titulo_obtenido)<=160),
 add column area_desempeno text check(char_length(area_desempeno)<=160),
 add column formacion_complementaria text check(char_length(formacion_complementaria)<=500),
 add column estudios_en_curso text check(char_length(estudios_en_curso)<=300),
 add column academico_confirmado boolean not null default false;
do $migration$
declare d text; n text;
begin
 select pg_get_functiondef('public.registrar_integrante_internacional(jsonb)'::regprocedure) into d;
 n:=replace(d,'whatsapp_username, correo, grado, laboral, carrera, postgrado, doctorado, linkedin,','whatsapp_username, correo, grado, laboral, carrera, postgrado, doctorado, linkedin, titulo_obtenido, area_desempeno, formacion_complementaria, estudios_en_curso, academico_confirmado,');
 n:=replace(n,'nullif(p_datos->>''doctorado'',''''), nullif(p_datos->>''linkedin'',''''), v_sitio_web','nullif(p_datos->>''doctorado'',''''), nullif(p_datos->>''linkedin'',''''), nullif(trim(p_datos->>''titulo_obtenido''),''''), nullif(trim(p_datos->>''area_desempeno''),''''), nullif(trim(p_datos->>''formacion_complementaria''),''''), nullif(trim(p_datos->>''estudios_en_curso''),''''), coalesce((p_datos->>''academico_confirmado'')::boolean,false), v_sitio_web');
 if n=d or position('academico_confirmado' in n)=0 then raise exception 'registration anchor';end if;
 execute n;
 select pg_get_functiondef('public.actualizar_integrante_internacional(text,text,text,jsonb)'::regprocedure) into d;
 n:=replace(d,'doctorado = nullif(p_datos->>''doctorado'','''')','doctorado = nullif(p_datos->>''doctorado'',''''), titulo_obtenido=case when p_datos ? ''titulo_obtenido'' then nullif(trim(p_datos->>''titulo_obtenido''),'''') else i.titulo_obtenido end, area_desempeno=case when p_datos ? ''area_desempeno'' then nullif(trim(p_datos->>''area_desempeno''),'''') else i.area_desempeno end, formacion_complementaria=case when p_datos ? ''formacion_complementaria'' then nullif(trim(p_datos->>''formacion_complementaria''),'''') else i.formacion_complementaria end, estudios_en_curso=case when p_datos ? ''estudios_en_curso'' then nullif(trim(p_datos->>''estudios_en_curso''),'''') else i.estudios_en_curso end, academico_confirmado=case when p_datos ? ''academico_confirmado'' then coalesce((p_datos->>''academico_confirmado'')::boolean,false) when i.grado is distinct from coalesce(nullif(p_datos->>''grado'',''''),i.grado) or i.carrera is distinct from coalesce(nullif(p_datos->>''carrera'',''''),i.carrera) or i.postgrado is distinct from nullif(p_datos->>''postgrado'','''') or i.doctorado is distinct from nullif(p_datos->>''doctorado'','''') then false else i.academico_confirmado end');
 if n=d then raise exception 'update anchor';end if; execute n;
 select pg_get_functiondef('public.directorio_internacional_v1()'::regprocedure) into d;
 n:=replace(d,'''grado'',i.grado,''carrera'',i.carrera,''postgrado'',i.postgrado,''doctorado'',i.doctorado,','''grado'',i.grado,''carrera'',i.carrera,''postgrado'',i.postgrado,''doctorado'',i.doctorado,''titulo_obtenido'',i.titulo_obtenido,''area_desempeno'',i.area_desempeno,''formacion_complementaria'',i.formacion_complementaria,''estudios_en_curso'',i.estudios_en_curso,''academico_confirmado'',i.academico_confirmado,');
 if n=d then raise exception 'directory anchor';end if;execute n;
end $migration$;
